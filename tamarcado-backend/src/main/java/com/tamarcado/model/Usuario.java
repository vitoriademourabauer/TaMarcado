package com.tamarcado.model;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.annotation.JsonIgnore;

public class Usuario {

    private Long id;
    private String nome;
    private String email;

    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    private String senha;

    @JsonIgnore
    private String senhaHash;

    private String telefoneWhatsApp;
    private boolean optInWhatsApp;
    private int antecedenciaMinutos;
    private String provedorLogin;
    
    @JsonIgnore
    private String googleSub;

    public Usuario() {
        this.provedorLogin = "LOCAL";
    }

    public Usuario(
            Long id,
            String nome,
            String email,
            String telefoneWhatsApp,
            boolean optInWhatsApp,
            int antecedenciaMinutos
    ) {
        this.id = id;
        this.nome = nome;
        this.email = email;
        this.telefoneWhatsApp = telefoneWhatsApp;
        this.optInWhatsApp = optInWhatsApp;
        this.antecedenciaMinutos = antecedenciaMinutos;
        this.provedorLogin = "LOCAL";
    }

    public Usuario(
            Long id,
            String nome,
            String email,
            String telefoneWhatsApp,
            boolean optInWhatsApp,
            int antecedenciaMinutos,
            String provedorLogin,
            String googleSub
    ) {
        this.id = id;
        this.nome = nome;
        this.email = email;
        this.telefoneWhatsApp = telefoneWhatsApp;
        this.optInWhatsApp = optInWhatsApp;
        this.antecedenciaMinutos = antecedenciaMinutos;
        this.provedorLogin = provedorLogin;
        this.googleSub = googleSub;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getNome() {
        return nome;
    }

    public void setNome(String nome) {
        this.nome = nome;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getSenha() {
        return senha;
    }

    public void setSenha(String senha) {
        this.senha = senha;
    }

    public String getSenhaHash() {
        return senhaHash;
    }

    public void setSenhaHash(String senhaHash) {
        this.senhaHash = senhaHash;
    }

    public String getTelefoneWhatsApp() {
        return telefoneWhatsApp;
    }

    public void setTelefoneWhatsApp(String telefoneWhatsApp) {
        this.telefoneWhatsApp = telefoneWhatsApp;
    }

    public boolean isOptInWhatsApp() {
        return optInWhatsApp;
    }

    public void setOptInWhatsApp(boolean optInWhatsApp) {
        this.optInWhatsApp = optInWhatsApp;
    }

    public int getAntecedenciaMinutos() {
        return antecedenciaMinutos;
    }

    public void setAntecedenciaMinutos(int antecedenciaMinutos) {
        this.antecedenciaMinutos = antecedenciaMinutos;
    }

    public String getProvedorLogin() {
        return provedorLogin;
    }

    public void setProvedorLogin(String provedorLogin) {
        this.provedorLogin = provedorLogin;
    }

    public String getGoogleSub() {
        return googleSub;
    }

    public void setGoogleSub(String googleSub) {
        this.googleSub = googleSub;
    }
}