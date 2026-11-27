package com.tamarcado.model;

// classe base para notificações, que pode ser estendida para tipos específicos de notificações

public class NotificacaoBase {
    
    private Long id;
    private String mensagem;
    private int tentativas;
    private boolean enviada;
 
    public NotificacaoBase(String mensagem) {
        this.mensagem = mensagem;
        this.tentativas = 0;
        this.enviada = false;
    }

    // aqui registra uma tentativa e marca como enviada se houve sucesso
    public void registrarTentativa(boolean sucesso) {
        this.tentativas = this.tentativas + 1;
        if (sucesso) {
            this.enviada = true;
        }
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getMensagem() {
        return mensagem;
    }

    public int getTentativas() {
        return tentativas;
    }

    public boolean isEnviada() {
        return enviada;
    }
}
