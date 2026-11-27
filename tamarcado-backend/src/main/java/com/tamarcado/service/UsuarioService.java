package com.tamarcado.service;

import com.google.api.client.googleapis.auth.oauth2.GoogleIdToken;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdTokenVerifier;
import com.google.api.client.http.javanet.NetHttpTransport;
import com.google.api.client.json.gson.GsonFactory;
import com.tamarcado.model.Usuario;
import com.tamarcado.repositories.UsuarioRepository;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.sql.SQLException;
import java.util.Base64;
import java.util.Collections;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class UsuarioService {

    private final UsuarioRepository usuarioRepository;
    private final GoogleIdTokenVerifier googleVerifier;

    public UsuarioService(UsuarioRepository usuarioRepository) {
        this.usuarioRepository = usuarioRepository;
        String clientId = lerGoogleClientId();
        this.googleVerifier = new GoogleIdTokenVerifier.Builder(
                new NetHttpTransport(),
                GsonFactory.getDefaultInstance()
        )
                .setAudience(Collections.singletonList(clientId))
                .build();
    }

    private String lerGoogleClientId() {
        String prop = System.getProperty("GOOGLE_CLIENT_ID");
        if (prop != null && !prop.isBlank()) {
            return prop.trim();
        }
        String env = System.getenv("GOOGLE_CLIENT_ID");
        if (env != null && !env.isBlank()) {
            return env.trim();
        }
        return "";
    }

    private GoogleIdToken.Payload verificarIdTokenGoogle(String idToken) {
        String clientId = lerGoogleClientId();
        if (clientId.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "GOOGLE_CLIENT_ID não configurado no servidor."
            );
        }
        if (idToken == null || idToken.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Token do Google (idToken) é obrigatório para autenticação com Google."
            );
        }
        try {
            GoogleIdToken tokenVerificado = googleVerifier.verify(idToken.trim());
            if (tokenVerificado == null || tokenVerificado.getPayload() == null) {
                throw new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Token do Google inválido ou expirado."
                );
            }
            return tokenVerificado.getPayload();
        } catch (GeneralSecurityException | IOException e) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Não foi possível validar o token com o Google."
            );
        }
    }

    public Usuario cadastrar(Usuario novoUsuario) throws SQLException {
        if (novoUsuario == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Dados do usuário são obrigatórios.");
        }

        String provedor = (novoUsuario.getProvedorLogin() == null || novoUsuario.getProvedorLogin().isBlank())
                ? "LOCAL"
                : novoUsuario.getProvedorLogin().trim().toUpperCase();

        novoUsuario.setProvedorLogin(provedor);

        if ("LOCAL".equals(provedor)) {
            if (novoUsuario.getEmail() == null || novoUsuario.getEmail().isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "E-mail é obrigatório.");
            }
            String emailNormalizado = novoUsuario.getEmail().trim().toLowerCase();

            Usuario existente = usuarioRepository.buscarPorEmail(emailNormalizado);
            if (existente != null) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "E-mail já cadastrado.");
            }

            if (novoUsuario.getSenha() == null || novoUsuario.getSenha().isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Senha é obrigatória no cadastro normal.");
            }

            novoUsuario.setEmail(emailNormalizado);
            novoUsuario.setSenhaHash(gerarHashSenha(novoUsuario.getSenha()));
            novoUsuario.setSenha(null);
            novoUsuario.setGoogleSub(null);
        } else if ("GOOGLE".equals(provedor)) {
            // Aceita o idToken vindo em googleSub (ou enviado pelo controller)
            GoogleIdToken.Payload payload = verificarIdTokenGoogle(novoUsuario.getGoogleSub());
            String emailGoogle = payload.getEmail();
            String subGoogle = payload.getSubject();

            if (emailGoogle == null || emailGoogle.isBlank() || subGoogle == null || subGoogle.isBlank()) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Dados da conta Google incompletos.");
            }

            String emailFinal = (novoUsuario.getEmail() != null && !novoUsuario.getEmail().isBlank())
                    ? novoUsuario.getEmail().trim().toLowerCase()
                    : emailGoogle.trim().toLowerCase();

            if (!emailFinal.equalsIgnoreCase(emailGoogle.trim())) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "O e-mail informado deve corresponder à conta Google conectada."
                );
            }

            Usuario existente = usuarioRepository.buscarPorEmail(emailFinal);
            if (existente != null) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "E-mail já cadastrado.");
            }

            if ((novoUsuario.getNome() == null || novoUsuario.getNome().isBlank()) && payload.get("name") != null) {
                novoUsuario.setNome(payload.get("name").toString());
            }

            novoUsuario.setEmail(emailFinal);
            novoUsuario.setGoogleSub(subGoogle);
            novoUsuario.setSenha(null);
            novoUsuario.setSenhaHash(null);
        } else {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Provedor inválido. Use LOCAL ou GOOGLE.");
        }

        return usuarioRepository.cadastrar(novoUsuario);
    }

    public Usuario cadastrarGoogle(
        String idToken,
        String telefoneWhatsApp,
        boolean optInWhatsApp,
        int antecedenciaMinutos
    ) throws SQLException {
        GoogleIdToken.Payload claims = verificarIdTokenGoogle(idToken);

        String emailGoogle = claims.getEmail();
        String subGoogle = claims.getSubject();

        if (emailGoogle == null || emailGoogle.isBlank()
                || subGoogle == null || subGoogle.isBlank()
                || !Boolean.TRUE.equals(claims.getEmailVerified())) {
            throw new ResponseStatusException(
                HttpStatus.UNAUTHORIZED,
                "A conta Google não possui dados verificados."
            );
        }

        String email = emailGoogle.trim().toLowerCase();

        if (usuarioRepository.buscarPorEmail(email) != null) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Este e-mail já possui cadastro. Faça login com esse cadastro."
            );
        }

        Usuario novoUsuario = new Usuario();

        Object nomeGoogle = claims.get("name");
        novoUsuario.setNome(nomeGoogle == null ? email : nomeGoogle.toString());
        novoUsuario.setEmail(email);
        novoUsuario.setTelefoneWhatsApp(telefoneWhatsApp);
        novoUsuario.setOptInWhatsApp(optInWhatsApp);
        novoUsuario.setAntecedenciaMinutos(antecedenciaMinutos);
        novoUsuario.setProvedorLogin("GOOGLE");
        novoUsuario.setGoogleSub(subGoogle);
        novoUsuario.setSenha(null);
        novoUsuario.setSenhaHash(null);

        return usuarioRepository.cadastrar(novoUsuario);
    }

    public Usuario autenticar(String email, String senha, String provedorInformado, String idTokenOuSub) throws SQLException {
        String provedor = (provedorInformado == null || provedorInformado.isBlank())
                ? "LOCAL"
                : provedorInformado.trim().toUpperCase();

        if ("GOOGLE".equals(provedor)) {
            GoogleIdToken.Payload payload = verificarIdTokenGoogle(idTokenOuSub);
            String emailGoogle = payload.getEmail();
            String subGoogle = payload.getSubject();

            if (emailGoogle == null || emailGoogle.isBlank() || subGoogle == null || subGoogle.isBlank()) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Dados da conta Google incompletos.");
            }

            Usuario usuario = usuarioRepository.buscarPorGoogleSub(subGoogle);
            
            if (usuario == null) {
                throw new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Conta Google não cadastrada. Utilize a opção 'Se cadastrar'."
                );
            }

            if (!"GOOGLE".equalsIgnoreCase(usuario.getProvedorLogin())) {
                throw new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Este e-mail foi cadastrado com login normal (senha)."
                );
            }

            if (usuario.getGoogleSub() != null && !usuario.getGoogleSub().isBlank()
                    && !subGoogle.equals(usuario.getGoogleSub())) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Falha na autenticação com Google.");
            }

            return usuario;
        }

        if ("LOCAL".equals(provedor)) {
            if (email == null || email.isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "E-mail é obrigatório.");
            }

            Usuario usuario = usuarioRepository.buscarPorEmail(email.trim().toLowerCase());
            if (usuario == null) {
                throw new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Usuário não encontrado. Utilize a opção 'Se cadastrar'."
                );
            }

            if (!"LOCAL".equalsIgnoreCase(usuario.getProvedorLogin())
                    || !conferirSenha(senha, usuario.getSenhaHash())) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "E-mail ou senha inválidos.");
            }

            return usuario;
        }

        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Provedor inválido. Use LOCAL ou GOOGLE.");
    }

    public String gerarHashSenha(String senhaPura) {
        try {
            byte[] salt = new byte[16];
            new SecureRandom().nextBytes(salt);
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            md.update(salt);
            byte[] digest = md.digest(senhaPura.getBytes(StandardCharsets.UTF_8));
            return Base64.getEncoder().encodeToString(salt) + ":" + Base64.getEncoder().encodeToString(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("Erro ao gerar hash da senha", e);
        }
    }

    public boolean conferirSenha(String senhaPura, String senhaHash) {
        if (senhaPura == null || senhaHash == null || !senhaHash.contains(":")) {
            return false;
        }
        try {
            String[] partes = senhaHash.split(":", 2);
            byte[] salt = Base64.getDecoder().decode(partes[0]);
            byte[] hashEsperado = Base64.getDecoder().decode(partes[1]);

            MessageDigest md = MessageDigest.getInstance("SHA-256");
            md.update(salt);
            byte[] hashCalculado = md.digest(senhaPura.getBytes(StandardCharsets.UTF_8));
            return MessageDigest.isEqual(hashEsperado, hashCalculado);
        } catch (IllegalArgumentException | NoSuchAlgorithmException e) {
            return false;
        }
    }
}