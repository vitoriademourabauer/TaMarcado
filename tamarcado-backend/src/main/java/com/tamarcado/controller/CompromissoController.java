package com.tamarcado.controller;

import java.sql.SQLException;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeParseException;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.tamarcado.model.Categoria;
import com.tamarcado.model.Compromisso;
import com.tamarcado.model.NotificacaoLembrete;
import com.tamarcado.daos.NotificacaoLembreteDAO;
import com.tamarcado.model.Usuario;
import com.tamarcado.repositories.CategoriaRepository;
import com.tamarcado.repositories.CompromissoRepository;
import com.tamarcado.repositories.UsuarioRepository;
import com.tamarcado.service.FeriadoService;
import com.tamarcado.service.UsuarioService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "http://localhost:5173", allowCredentials = "true")
@Tag(name = "TáMarcado API", description = "Endpoints de usuários, compromissos e feriados nacionais")
public class CompromissoController {

    private final CompromissoRepository compromissoRepository;
    private final UsuarioRepository usuarioRepository;
    private final UsuarioService usuarioService;
    private final NotificacaoLembreteDAO notificacaoLembreteDAO;
    private final FeriadoService feriadoService;
    private final CategoriaRepository categoriaRepository;
    
    public CompromissoController(
        CompromissoRepository compromissoRepository,
        UsuarioRepository usuarioRepository,
        UsuarioService usuarioService,
        NotificacaoLembreteDAO notificacaoLembreteDAO,
        FeriadoService feriadoService,
        CategoriaRepository categoriaRepository
    ) {
        this.compromissoRepository = compromissoRepository;
        this.usuarioRepository = usuarioRepository;
        this.usuarioService = usuarioService;
        this.notificacaoLembreteDAO = notificacaoLembreteDAO;
        this.feriadoService = feriadoService;
        this.categoriaRepository = categoriaRepository;
    }

    public record LoginRequest(String email, String senha, String provedorLogin, String idToken, String googleSub) {}

    public record GoogleCadastroRequest(
        String idToken,
        Integer antecedenciaMinutos
    ) {}

    // --- Usuários (Login e Cadastro - Normal ou Google) ---

    @PostMapping("/usuarios/cadastro")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Cadastra usuário após escolha explícita (Cadastro Normal ou Cadastro com Google)")
    public Usuario cadastrarUsuario(@RequestBody Usuario novoUsuario) throws SQLException {
        return usuarioService.cadastrar(novoUsuario);
    }

    @PostMapping("/usuarios/cadastro/google")
    @ResponseStatus(HttpStatus.CREATED)
    public Usuario cadastrarGoogle(@RequestBody GoogleCadastroRequest req) throws SQLException {
        if (req == null) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Dados do cadastro são obrigatórios."
            );
        }

        int antecedencia = req.antecedenciaMinutos() == null
                || req.antecedenciaMinutos() <= 0
                ? 30
                : req.antecedenciaMinutos();

        return usuarioService.cadastrarGoogle(
            req.idToken(),
            antecedencia
        );
    }

    @PostMapping("/usuarios/login")
    @Operation(summary = "Autentica usuário cadastrado (Login Normal ou Login com Google), sem auto-cadastro")
    public Usuario login(@RequestBody LoginRequest req, HttpServletRequest request) throws SQLException {
        if (req == null) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Dados de login são obrigatórios."
            );
        }

        String tokenOuSub = (req.idToken() != null && !req.idToken().isBlank())
                ? req.idToken()
                : req.googleSub();

        Usuario usuarioAutenticado = usuarioService.autenticar(
            req.email(),
            req.senha(),
            req.provedorLogin(),
            tokenOuSub
        );

        HttpSession sessaoAnterior = request.getSession(false);
        if (sessaoAnterior != null) {
            sessaoAnterior.invalidate();
        }
        HttpSession novaSessao = request.getSession(true);
        novaSessao.setAttribute("usuarioId", usuarioAutenticado.getId());

        return usuarioAutenticado;
    }

    @PostMapping("/usuarios/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session != null) {
            session.invalidate();
        }
    }

    @GetMapping("/usuarios/sessao")
    public Usuario obterSessao(HttpServletRequest request) throws SQLException {
        Long usuarioId = usuarioIdAutenticado(request);
        Usuario usuario = usuarioRepository.buscarPorId(usuarioId);
        if (usuario == null) {
            request.getSession(false).invalidate();
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sessão inválida. Entre novamente.");
        }
        return usuario;
    }

    // --- Compromissos e Feriados ---

    @GetMapping("/compromissos")
    @Operation(summary = "Lista os compromissos do usuário autenticado")
    public List<Compromisso> listar(HttpServletRequest request) throws SQLException {
        Long usuarioId = usuarioIdAutenticado(request);
        return compromissoRepository.listarPorUsuarioId(usuarioId);
    }

    @GetMapping("/notificacoes")
    @Operation(summary = "Lista os lembretes do usuário autenticado")
    public List<NotificacaoLembrete> listarNotificacoes(HttpServletRequest request) throws SQLException {
        Long usuarioId = usuarioIdAutenticado(request);
        return notificacaoLembreteDAO.listarPorUsuarioId(usuarioId);
    }

    @PatchMapping("/notificacoes/{id}/lida")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void marcarNotificacaoComoLida(@PathVariable Long id, HttpServletRequest request) throws SQLException {
        notificacaoLembreteDAO.marcarComoLida(id, usuarioIdAutenticado(request));
    }

    @DeleteMapping("/notificacoes/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removerNotificacao(@PathVariable Long id, HttpServletRequest request) throws SQLException {
        notificacaoLembreteDAO.remover(id, usuarioIdAutenticado(request));
    }

    @GetMapping("/compromissos/feriados")
    @Operation(summary = "Consulta feriados nacionais para uma data (AAAA-MM-DD)")
    public List<String> verificarFeriados(@RequestParam(name = "data", required = false) String data) {
        if (data == null || data.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe o parâmetro 'data' no formato AAAA-MM-DD.");
        }
        try {
            return feriadoService.buscarFeriadosNaData(LocalDate.parse(data));
        } catch (DateTimeParseException erro) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Data inválida. Use o formato AAAA-MM-DD.");
        }
    }

    @GetMapping("/categorias")
    public List<Categoria> listarCategorias() throws SQLException {
        return categoriaRepository.listarTodas();
    }

    @PostMapping("/compromissos")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Cria compromisso e dispara notificação de confirmação")
    public Compromisso criar(@RequestBody Compromisso novo, HttpServletRequest request) throws SQLException {
        Long usuarioId = usuarioIdAutenticado(request);
        if (novo == null) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Dados do compromisso são obrigatórios."
            );
        }
        validarAntecedenciaLembrete(novo.getLembreteAntecedenciaMinutos());
        novo.setUsuarioId(usuarioId);

        if (novo.getCategoriaId() == null || categoriaRepository.buscarPorId(novo.getCategoriaId()) == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Selecione uma categoria válida."
            );
        }

        try {
            Compromisso.validar(novo.getTitulo(), novo.getDataHoraInicio(), novo.getDataHoraFim());
        }
        
        catch (IllegalArgumentException erro) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, erro.getMessage());
        }
        validarTempoAntecedencia(
                novo.getDataHoraInicio(),
                novo.getLembreteAntecedenciaMinutos()
        );

        if (usuarioRepository.buscarPorId(usuarioId) == null) {
            request.getSession(false).invalidate();
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sessão inválida. Entre novamente.");
        }

        Compromisso salvo = compromissoRepository.salvar(novo);

        return salvo;
    }

    @PutMapping("/compromissos/{id}")
    @Operation(summary = "Altera compromisso e dispara notificação de alteração")
    public Compromisso atualizar(
            @PathVariable Long id,
            @RequestBody Compromisso dados,
            HttpServletRequest request
    ) throws SQLException {
        Long usuarioId = usuarioIdAutenticado(request);
        Compromisso atual = compromissoRepository.buscarPorId(id, usuarioId);
        if (atual == null) {
            throw new ResponseStatusException(
                HttpStatus.NOT_FOUND, 
                "Compromisso não encontrado.");
        }
        if (dados == null || dados.getCategoriaId() == null || categoriaRepository.buscarPorId(dados.getCategoriaId()) == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Selecione uma categoria válida."
            );
        }
        validarAntecedenciaLembrete(dados.getLembreteAntecedenciaMinutos());
        try {
            atual.alterar(dados.getTitulo(), dados.getDataHoraInicio(), dados.getDataHoraFim());
        }
        catch (IllegalArgumentException erro) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, erro.getMessage());
        }
        catch (IllegalStateException erro) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, erro.getMessage());
        }
        validarTempoAntecedencia(
                dados.getDataHoraInicio(),
                dados.getLembreteAntecedenciaMinutos()
        );

        atual.setCategoriaId(dados.getCategoriaId());
        atual.setDescricao(dados.getDescricao());
        atual.setLembreteAntecedenciaMinutos(dados.getLembreteAntecedenciaMinutos());
        compromissoRepository.atualizar(atual, usuarioId);
        
        return atual;
    }

    @PostMapping("/compromissos/{id}/cancelar")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Cancela compromisso e dispara notificação de cancelamento")
    public void cancelar(@PathVariable Long id, HttpServletRequest request) throws SQLException {
        Long usuarioId = usuarioIdAutenticado(request);
        Compromisso atual = compromissoRepository.buscarPorId(id, usuarioId);
        if (atual == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Compromisso não encontrado.");
        }
        try {
            atual.cancelar();
        } catch (IllegalStateException erro) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, erro.getMessage());
        }
        compromissoRepository.atualizar(atual, usuarioId);
    }

    @PostMapping("/compromissos/{id}/concluir")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Marca compromisso como concluído")
    public void concluir(@PathVariable Long id, HttpServletRequest request) throws SQLException {
        Long usuarioId = usuarioIdAutenticado(request);
        Compromisso atual = compromissoRepository.buscarPorId(id, usuarioId);
        if (atual == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Compromisso não encontrado.");
        }
        try {
            atual.concluir();
        } catch (IllegalStateException erro) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, erro.getMessage());
        }
        compromissoRepository.atualizar(atual, usuarioId);
    }

    @DeleteMapping("/compromissos/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void excluir(@PathVariable Long id, HttpServletRequest request) throws SQLException {
        Long usuarioId = usuarioIdAutenticado(request);
        Compromisso atual = compromissoRepository.buscarPorId(id, usuarioId);

        if (atual == null) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Compromisso não encontrado."
            );
        }

        compromissoRepository.excluir(id, usuarioId);
    }

    private Long usuarioIdAutenticado(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        Object usuarioId = session == null ? null : session.getAttribute("usuarioId");
        if (usuarioId instanceof Long id) {
            return id;
        }
        throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sessão ausente ou expirada. Entre novamente.");
    }

    private void validarAntecedenciaLembrete(int antecedenciaMinutos) {
        if (antecedenciaMinutos < 0 || antecedenciaMinutos > 10080) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "A antecedência do lembrete deve estar entre 0 e 10080 minutos."
            );
        }
    }

    private void validarTempoAntecedencia(LocalDateTime inicio, int antecedenciaMinutos) {
        if (antecedenciaMinutos > 0
                && !inicio.isAfter(LocalDateTime.now().plusMinutes(antecedenciaMinutos))) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "O início precisa estar depois do horário do lembrete. Escolha uma antecedência menor ou um horário mais distante."
            );
        }
    }
}
