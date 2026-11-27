package com.tamarcado.daos;

import com.tamarcado.model.NotificacaoLembrete;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

public class NotificacaoLembreteDAO {

    public int gerarLembretesVencidos(LocalDateTime agora) throws SQLException {
        String sql = "INSERT INTO tamarcado_notificacoes_lembrete "
                   + "(usuario_id, compromisso_id, titulo, mensagem, criada_em, lida, removida) "
                   + "SELECT c.usuario_id, c.id, c.titulo, "
                   + "CONCAT('Seu compromisso começa em ', DATE_FORMAT(c.data_hora_inicio, '%d/%m/%Y às %H:%i'), '.') , "
                   + "?, FALSE, FALSE "
                   + "FROM tamarcado_compromissos c "
                   + "LEFT JOIN tamarcado_notificacoes_lembrete n ON n.compromisso_id = c.id "
                   + "WHERE n.id IS NULL "
                   + "AND c.status NOT IN ('CANCELADO', 'CONCLUIDO') "
                   + "AND c.lembrete_antecedencia_minutos > 0 "
                   + "AND c.data_hora_inicio > ? "
                   + "AND c.data_hora_inicio <= DATE_ADD(?, INTERVAL c.lembrete_antecedencia_minutos MINUTE)";

        try (Connection conn = ConexaoBanco.obterConexao();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            Timestamp instante = Timestamp.valueOf(agora);
            stmt.setTimestamp(1, instante);
            stmt.setTimestamp(2, instante);
            stmt.setTimestamp(3, instante);
            return stmt.executeUpdate();
        }
    }

    public List<NotificacaoLembrete> listarPorUsuarioId(Long usuarioId) throws SQLException {
        String sql = "SELECT id, compromisso_id, titulo, mensagem, criada_em, lida "
                   + "FROM tamarcado_notificacoes_lembrete "
                   + "WHERE usuario_id = ? AND removida = FALSE "
                   + "ORDER BY criada_em DESC, id DESC";
        List<NotificacaoLembrete> notificacoes = new ArrayList<>();

        try (Connection conn = ConexaoBanco.obterConexao();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setLong(1, usuarioId);
            try (ResultSet rs = stmt.executeQuery()) {
                while (rs.next()) {
                    notificacoes.add(mapear(rs));
                }
            }
        }
        return notificacoes;
    }

    public void marcarComoLida(Long id, Long usuarioId) throws SQLException {
        String sql = "UPDATE tamarcado_notificacoes_lembrete "
                   + "SET lida = TRUE WHERE id = ? AND usuario_id = ? AND removida = FALSE";

        try (Connection conn = ConexaoBanco.obterConexao();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setLong(1, id);
            stmt.setLong(2, usuarioId);
            stmt.executeUpdate();
        }
    }

    public void remover(Long id, Long usuarioId) throws SQLException {
        String sql = "UPDATE tamarcado_notificacoes_lembrete "
                   + "SET removida = TRUE WHERE id = ? AND usuario_id = ? AND removida = FALSE";

        try (Connection conn = ConexaoBanco.obterConexao();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setLong(1, id);
            stmt.setLong(2, usuarioId);
            stmt.executeUpdate();
        }
    }

    private NotificacaoLembrete mapear(ResultSet rs) throws SQLException {
        NotificacaoLembrete notificacao = new NotificacaoLembrete();
        notificacao.setId(rs.getLong("id"));
        notificacao.setCompromissoId(rs.getLong("compromisso_id"));
        notificacao.setTitulo(rs.getString("titulo"));
        notificacao.setMensagem(rs.getString("mensagem"));
        Timestamp criadaEm = rs.getTimestamp("criada_em");
        notificacao.setCriadaEm(criadaEm == null ? null : criadaEm.toLocalDateTime());
        notificacao.setLida(rs.getBoolean("lida"));
        return notificacao;
    }
}
