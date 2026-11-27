package com.tamarcado.service;

import com.tamarcado.daos.NotificacaoLembreteDAO;
import java.sql.SQLException;
import java.time.LocalDateTime;
import java.util.logging.Level;
import java.util.logging.Logger;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class LembreteScheduler {

    private static final Logger LOGGER = Logger.getLogger(LembreteScheduler.class.getName());
    private final NotificacaoLembreteDAO notificacaoDAO;

    public LembreteScheduler(NotificacaoLembreteDAO notificacaoDAO) {
        this.notificacaoDAO = notificacaoDAO;
    }

    @Scheduled(fixedDelay = 15000)
    public void gerarLembretesVencidos() {
        try {
            notificacaoDAO.gerarLembretesVencidos(LocalDateTime.now());
        } catch (SQLException erro) {
            LOGGER.log(Level.SEVERE, "Não foi possível gerar os lembretes pendentes.", erro);
        }
    }
}
