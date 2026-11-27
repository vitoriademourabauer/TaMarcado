package com.tamarcado.daos;

import com.tamarcado.model.NotificacaoCompromisso;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.SQLException;

// Registra notificacoes enviadas ou tentadas na tabela tamarcado_notificacoes via JDBC
public class NotificacaoDAO {

    public void registrarNotificacao(NotificacaoCompromisso notificacao) throws SQLException {
        String sql = "INSERT INTO tamarcado_notificacoes "
                   + "(compromisso_id, canal, tipo, mensagem, tentativas, enviada) "
                   + "VALUES (?, ?, ?, ?, ?, ?)";

        try (Connection conn = ConexaoBanco.obterConexao();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setLong(1, notificacao.getCompromissoId());
            stmt.setString(2, "WHATSAPP");
            stmt.setString(3, notificacao.getTipo() != null ? notificacao.getTipo().name() : "CONFIRMACAO");
            stmt.setString(4, notificacao.getMensagem());
            stmt.setInt(5, notificacao.getTentativas());
            stmt.setBoolean(6, notificacao.isEnviada());
            stmt.executeUpdate();
        }
    }
}