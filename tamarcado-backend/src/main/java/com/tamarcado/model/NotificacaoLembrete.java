package com.tamarcado.model;

import java.time.LocalDateTime;

public class NotificacaoLembrete {

    private Long id;
    private Long compromissoId;
    private String titulo;
    private String mensagem;
    private LocalDateTime criadaEm;
    private boolean lida;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getCompromissoId() {
        return compromissoId;
    }

    public void setCompromissoId(Long compromissoId) {
        this.compromissoId = compromissoId;
    }

    public String getTitulo() {
        return titulo;
    }

    public void setTitulo(String titulo) {
        this.titulo = titulo;
    }

    public String getMensagem() {
        return mensagem;
    }

    public void setMensagem(String mensagem) {
        this.mensagem = mensagem;
    }

    public LocalDateTime getCriadaEm() {
        return criadaEm;
    }

    public void setCriadaEm(LocalDateTime criadaEm) {
        this.criadaEm = criadaEm;
    }

    public boolean isLida() {
        return lida;
    }

    public void setLida(boolean lida) {
        this.lida = lida;
    }
}
