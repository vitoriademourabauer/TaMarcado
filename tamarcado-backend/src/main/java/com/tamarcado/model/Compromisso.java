package com.tamarcado.model;

import java.time.LocalDateTime;

public class Compromisso {
    private Long id;
    private Long usuarioId;
    private Long categoriaId;
    private String titulo;
    private String descricao;
    private LocalDateTime dataHoraInicio;
    private LocalDateTime dataHoraFim;
    private int lembreteAntecedenciaMinutos;
    private StatusCompromisso status = StatusCompromisso.AGENDADO;

    public Compromisso() {}

    public Compromisso(Long id, Long usuarioId, Long categoriaId, String titulo, String descricao, LocalDateTime dataHoraInicio, LocalDateTime dataHoraFim) {
        this.id = id;
        this.usuarioId = usuarioId;
        this.categoriaId = categoriaId;
        this.titulo = titulo;
        this.descricao = descricao;
        this.dataHoraInicio = dataHoraInicio;
        this.dataHoraFim = dataHoraFim;
    }

    // atualiza os dados de um compromisso ativo e registra a transicao de estado.
    public void alterar(String titulo, LocalDateTime inicio, LocalDateTime fim) {
        validar(titulo, inicio, fim);
        if (status == StatusCompromisso.CANCELADO) throw new IllegalStateException("Compromisso cancelado nao pode ser alterado.");
        if (status == StatusCompromisso.CONCLUIDO) throw new IllegalStateException("Compromisso concluido nao pode ser alterado.");
        this.titulo = titulo.trim();
        this.dataHoraInicio = inicio;
        this.dataHoraFim = fim;
        this.status = StatusCompromisso.ALTERADO;
    }

    // realiza cancelamento logico, preservando o registro para consulta/historico
    public void cancelar() {
        if (status == StatusCompromisso.CANCELADO) throw new IllegalStateException("Compromisso ja esta cancelado.");
        if (status == StatusCompromisso.CONCLUIDO) throw new IllegalStateException("Compromisso concluido nao pode ser cancelado.");
        this.status = StatusCompromisso.CANCELADO;
    }

    public void concluir() {
        if (status == StatusCompromisso.CANCELADO) throw new IllegalStateException("Compromisso cancelado nao pode ser concluido.");
        if (status == StatusCompromisso.CONCLUIDO) throw new IllegalStateException("Compromisso ja esta concluido.");
        this.status = StatusCompromisso.CONCLUIDO;
    }

    // garante os invariantes minimos antes de persistir ou alterar um compromisso
    public static void validar(String titulo, LocalDateTime inicio, LocalDateTime fim) {
        if (titulo == null || titulo.isBlank()) throw new IllegalArgumentException("Titulo do compromisso obrigatorio.");
        if (titulo.trim().length() > 255) throw new IllegalArgumentException("Titulo deve ter no maximo 255 caracteres.");
        if (inicio == null || fim == null) throw new IllegalArgumentException("Data e hora de inicio e fim obrigatorias.");
        if (!inicio.isAfter(LocalDateTime.now())) {
            throw new IllegalArgumentException("A data e hora de início devem estar no futuro.");
        }
        if (!fim.isAfter(inicio)) throw new IllegalArgumentException("O fim deve ser posterior ao inicio.");
    }

    public Long getId() { 
        return id;
    }

    public void setId(Long id) { 
        this.id = id;
    }
    
    public Long getUsuarioId() {
        return usuarioId;
    }

    public void setUsuarioId(Long usuarioId) { 
        this.usuarioId = usuarioId;
    }

    public Long getCategoriaId() {
        return categoriaId;
    }

    public void setCategoriaId(Long categoriaId) {
        this.categoriaId = categoriaId; 
    }
    public String getTitulo() { 
        return titulo; 
    }

    public void setTitulo(String titulo) { 
        this.titulo = titulo;
    }

    public String getDescricao() { 
        return descricao; 
    }

    public void setDescricao(String descricao) { 
        this.descricao = descricao; 
    }

    public LocalDateTime getDataHoraInicio() { 
        return dataHoraInicio; 
    }

    public void setDataHoraInicio(LocalDateTime dataHoraInicio) { 
        this.dataHoraInicio = dataHoraInicio; 
    }

    public LocalDateTime getDataHoraFim() { 
        return dataHoraFim; 
    }

    public void setDataHoraFim(LocalDateTime dataHoraFim) { 
        this.dataHoraFim = dataHoraFim; 
    }

    public int getLembreteAntecedenciaMinutos() {
        return lembreteAntecedenciaMinutos;
    }

    public void setLembreteAntecedenciaMinutos(int lembreteAntecedenciaMinutos) {
        this.lembreteAntecedenciaMinutos = lembreteAntecedenciaMinutos;
    }

    public StatusCompromisso getStatus() { 
        return status; 
    }

    public void setStatus(StatusCompromisso status) { 
        this.status = status; 
    }
}
