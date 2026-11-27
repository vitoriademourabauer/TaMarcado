package com.tamarcado.notificacao;

import com.tamarcado.model.NotificacaoBase;
import com.tamarcado.model.Usuario;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

// Implementa o canal de envio via API HTTP do WhatsApp ("Fora das fontes")[cite: 6]
public class WhatsAppCanalNotificacao implements CanalNotificacao {

    private final String urlApi;
    private final String tokenApi;
    private final HttpClient clienteHttp;

    public WhatsAppCanalNotificacao(String urlApi, String tokenApi) {
        this.urlApi = urlApi;
        this.tokenApi = tokenApi;
        this.clienteHttp = HttpClient.newHttpClient();
    }

    @Override
    public boolean enviar(Usuario usuario, NotificacaoBase notificacao) {
        if (usuario == null || !usuario.isOptInWhatsApp()) {
            return false;
        }
        if (usuario.getTelefoneWhatsApp() == null || usuario.getTelefoneWhatsApp().isBlank()) {
            return false;
        }
        if (urlApi == null || urlApi.isBlank()) {
            return false;
        }

        String corpoJson = String.format(
                "{\"telefone\":\"%s\",\"mensagem\":\"%s\"}",
                escaparJson(usuario.getTelefoneWhatsApp()),
                escaparJson(notificacao.getMensagem())
        );

        try {
            HttpRequest requisicao = HttpRequest.newBuilder()
                    .uri(URI.create(urlApi))
                    .header("Content-Type", "application/json")
                    .header("Authorization", "Bearer " + tokenApi)
                    .POST(HttpRequest.BodyPublishers.ofString(corpoJson))
                    .build();

            HttpResponse<String> resposta = clienteHttp.send(requisicao, HttpResponse.BodyHandlers.ofString());
            return resposta.statusCode() >= 200 && resposta.statusCode() < 300;
        } catch (Exception erro) {
            return false;
        }
    }

    private String escaparJson(String texto) {
        return texto.replace("\\", "\\\\").replace("\"", "\\\"");
    }
}