 package com.tamarcado;

import com.tamarcado.daos.CompromissoDAO;
import com.tamarcado.daos.NotificacaoDAO;
import com.tamarcado.daos.UsuarioDAO;
import com.tamarcado.gateway.FeriadoGateway;
import com.tamarcado.notificacao.CanalNotificacao;
import com.tamarcado.notificacao.WhatsAppCanalNotificacao;
import com.tamarcado.repositories.CompromissoRepository;
import com.tamarcado.repositories.UsuarioRepository;
import com.tamarcado.service.FeriadoService;
import com.tamarcado.service.NotificacaoService;
import com.tamarcado.service.UsuarioService;
import com.tamarcado.daos.CategoriaDAO;
import com.tamarcado.repositories.CategoriaRepository;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;

@SpringBootApplication
public class App {

    public static void main(String[] args) {
        String serverPort = lerConfig("SERVER_PORT", "8080");
        System.setProperty("server.port", serverPort);

        SpringApplication.run(App.class, args);
    }

    public static String lerConfig(String chave, String padrao) {
        String prop = System.getProperty(chave);
        if (prop != null && !prop.isBlank()) {
            return prop.trim();
        }
        String env = System.getenv(chave);
        if (env != null && !env.isBlank()) {
            return env.trim();
        }
        return padrao;
    }

    @Bean
    public UsuarioDAO usuarioDAO() {
        return new UsuarioDAO();
    }

    @Bean
    public CompromissoDAO compromissoDAO() {
        return new CompromissoDAO();
    }

    @Bean
    public NotificacaoDAO notificacaoDAO() {
        return new NotificacaoDAO();
    }

    @Bean
    public CompromissoRepository compromissoRepository(CompromissoDAO compromissoDAO) {
        return new CompromissoRepository(compromissoDAO);
    }

    @Bean
    public UsuarioRepository usuarioRepository(UsuarioDAO usuarioDAO) {
        return new UsuarioRepository(usuarioDAO);
    }

    @Bean
    public UsuarioService usuarioService(UsuarioRepository usuarioRepository) {
        return new UsuarioService(usuarioRepository);
    }

    @Bean
    public FeriadoGateway feriadoGateway() {
        return new FeriadoGateway();
    }

    @Bean
    public FeriadoService feriadoService(FeriadoGateway feriadoGateway) {
        return new FeriadoService(feriadoGateway);
    }

    @Bean
    public CanalNotificacao canalNotificacao() {
        String urlApi = lerConfig("WHATSAPP_API_URL", "");
        String tokenApi = lerConfig("WHATSAPP_API_TOKEN", "");
        return new WhatsAppCanalNotificacao(urlApi, tokenApi);
    }

    @Bean
    public NotificacaoService notificacaoService(CanalNotificacao canalNotificacao, NotificacaoDAO notificacaoDAO) {
        return new NotificacaoService(canalNotificacao, notificacaoDAO, 3);
    }

    @Bean
    public CategoriaDAO categoriaDAO() {
        return new CategoriaDAO();
    }

    @Bean
    public CategoriaRepository categoriaRepository(CategoriaDAO categoriaDAO) {
        return new CategoriaRepository(categoriaDAO);
    }
}