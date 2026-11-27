package com.tamarcado.gateway;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

// Gateway de integracao HTTP com API externa de feriados nacionais ("Fora das fontes")
public class FeriadoGateway {

    private final HttpClient clienteHttp;

    public FeriadoGateway() {
        this.clienteHttp = HttpClient.newHttpClient();
    }

    public List<String> consultarFeriadosNaData(LocalDate data) {
        List<String> encontrados = new ArrayList<>();
        if (data == null) {
            return encontrados;
        }

        String url = "https://brasilapi.com.br/api/feriados/v1/" + data.getYear();
        try {
            HttpRequest requisicao = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .GET()
                    .build();

            HttpResponse<String> resposta = clienteHttp.send(requisicao, HttpResponse.BodyHandlers.ofString());
            if (resposta.statusCode() < 200 || resposta.statusCode() >= 300) {
                return encontrados;
            }

            Pattern padraoItem = Pattern.compile("\\{[^{}]*\"date\"\\s*:\\s*\"(\\d{4}-\\d{2}-\\d{2})\"[^{}]*\"name\"\\s*:\\s*\"([^\"]+)\"[^{}]*\\}");
            Matcher matcher = padraoItem.matcher(resposta.body());
            String dataAlvo = data.toString();

            while (matcher.find()) {
                String dataFeriado = matcher.group(1);
                String nomeFeriado = matcher.group(2);
                if (dataAlvo.equals(dataFeriado)) {
                    encontrados.add(nomeFeriado);
                }
            }
        } catch (Exception erro) {
            // Evita que falha externa derrube o fluxo principal
        }
        return encontrados;
    }
}