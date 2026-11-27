package com.tamarcado.service;

import com.tamarcado.daos.NotificacaoDAO;
import com.tamarcado.model.Compromisso;
import com.tamarcado.model.NotificacaoBase;
import com.tamarcado.model.NotificacaoCompromisso;
import com.tamarcado.model.TipoNotificacao;
import com.tamarcado.model.Usuario;
import com.tamarcado.notificacao.CanalNotificacao;
import java.sql.SQLException;

// Coordena montagem da mensagem, reenvios e registro no banco via NotificacaoDAO[cite: 6]
public class NotificacaoService {

    private final CanalNotificacao canal;
    private final NotificacaoDAO notificacaoDAO;
    private final int maximoTentativas;

    public NotificacaoService(CanalNotificacao canal, NotificacaoDAO notificacaoDAO, int maximoTentativas) {
        this.canal = canal;
        this.notificacaoDAO = notificacaoDAO;
        this.maximoTentativas = maximoTentativas;
    }

    public NotificacaoCompromisso notificarCompromisso(
            Usuario usuario,
            Compromisso compromisso,
            TipoNotificacao tipo
    ) throws SQLException {
        String mensagem = montarMensagem(tipo, compromisso);
        NotificacaoCompromisso notificacao = new NotificacaoCompromisso(compromisso.getId(), tipo, mensagem);

        enviarComReenvio(usuario, notificacao);
        notificacaoDAO.registrarNotificacao(notificacao);
        return notificacao;
    }

    public void enviarComReenvio(Usuario usuario, NotificacaoBase notificacao) {
        while (!notificacao.isEnviada() && notificacao.getTentativas() < maximoTentativas) {
            boolean enviou = canal.enviar(usuario, notificacao);
            notificacao.registrarTentativa(enviou);
        }
    }

    private String montarMensagem(TipoNotificacao tipo, Compromisso compromisso) {
        switch (tipo) {
            case CONFIRMACAO:
                return "TáMarcado! Compromisso confirmado: " + compromisso.getTitulo() + " em " + compromisso.getDataHoraInicio();
            case ALTERACAO:
                return "TáMarcado! Compromisso alterado: " + compromisso.getTitulo() + " para " + compromisso.getDataHoraInicio();
            case CANCELAMENTO:
                return "TáMarcado! Compromisso cancelado: " + compromisso.getTitulo();
            case LEMBRETE:
            default:
                return "TáMarcado! Lembrete: " + compromisso.getTitulo() + " começa em " + compromisso.getDataHoraInicio();
        }
    }
}