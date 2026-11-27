package com.tamarcado.daos;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;

// Centraliza a abertura da conexao JDBC com o banco MySQL usando variaveis do .env / ambiente
public class ConexaoBanco {

    private static final String DEFAULT_URL = "";
    private static final String DEFAULT_USUARIO = "";
    private static final String DEFAULT_SENHA = "";

    private static String resolverValor(String chave, String padrao) {
        String prop = System.getProperty(chave);
        if (prop != null && !prop.isBlank()) {
            return prop.trim();
        }
        String env = System.getenv(chave);
        if (env != null && !env.isBlank()) {
            return env.trim();
        }
        return padrao;
    }

    // Devolve uma conexao ativa com o banco de dados via JDBC
    public static Connection obterConexao() throws SQLException {
        String url = resolverValor("DB_URL", DEFAULT_URL);
        String usuario = resolverValor("DB_USER", DEFAULT_USUARIO);
        String senha = resolverValor("DB_PASSWORD", DEFAULT_SENHA);

        if (url.isBlank() || usuario.isBlank()) {
            throw new SQLException("Variáveis DB_URL e DB_USER não configuradas. Verifique o arquivo .env na raiz do projeto.");
        }

        return DriverManager.getConnection(url, usuario, senha);
    }
}