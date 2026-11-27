package com.tamarcado.notificacao;

import com.tamarcado.model.NotificacaoBase;
import com.tamarcado.model.Usuario;

// Interface que define o contrato de envio de notificacoes[cite: 6]
public interface CanalNotificacao {
    boolean enviar(Usuario usuario, NotificacaoBase notificacao);
}