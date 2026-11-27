package com.tamarcado.model;

//classe que representa uma notificação de compromisso, que pode ser enviada para o usuário
public class NotificacaoCompromisso extends NotificacaoBase {
    
    private final Long compromissoId;
    private final TipoNotificacao tipo;

    public NotificacaoCompromisso(Long compromissoId, TipoNotificacao tipo, String mensagem) {
        super(mensagem);
        this.compromissoId = compromissoId;
        this.tipo = tipo;
    }

    public Long getCompromissoId() {
        return compromissoId;
    }

    public TipoNotificacao getTipo() {
        return tipo;
    }
}
