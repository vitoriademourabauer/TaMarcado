package com.tamarcado.daos;

import com.tamarcado.model.Compromisso;
import com.tamarcado.model.StatusCompromisso;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.sql.Timestamp;
import java.util.ArrayList;
import java.util.List;

// Executa operacoes SQL via JDBC na tabela tamarcado_compromissos
public class CompromissoDAO {

    public Compromisso inserir(Compromisso compromisso) throws SQLException {
        String sql = "INSERT INTO tamarcado_compromissos "
                   + "(usuario_id, categoria_id, titulo, descricao, data_hora_inicio, data_hora_fim, status, lembrete_antecedencia_minutos) "
                   + "VALUES (?, ?, ?, ?, ?, ?, ?, ?)";

        try (Connection conn = ConexaoBanco.obterConexao();
             PreparedStatement stmt = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {

            stmt.setLong(1, compromisso.getUsuarioId());
            stmt.setLong(2, compromisso.getCategoriaId());
            stmt.setString(3, compromisso.getTitulo());
            stmt.setString(4, compromisso.getDescricao());
            stmt.setTimestamp(5, compromisso.getDataHoraInicio() != null 
                ? Timestamp.valueOf(compromisso.getDataHoraInicio()) : null);
            stmt.setTimestamp(6, compromisso.getDataHoraFim() != null
                ? Timestamp.valueOf(compromisso.getDataHoraFim()) : null);

            StatusCompromisso status = compromisso.getStatus() != null
                ? compromisso.getStatus()
                : StatusCompromisso.AGENDADO;
            stmt.setString(7, status.name());
            stmt.setInt(8, compromisso.getLembreteAntecedenciaMinutos());
            stmt.executeUpdate();

            try (ResultSet chaves = stmt.getGeneratedKeys()) {
                if (chaves.next()) {
                    compromisso.setId(chaves.getLong(1));
                }
            }
        }
        return compromisso;
    }

    public List<Compromisso> listarPorUsuarioId(Long usuarioId) throws SQLException {
        String sql = "SELECT id, usuario_id, categoria_id, titulo, descricao, data_hora_inicio, data_hora_fim, status, lembrete_antecedencia_minutos "
                   + "FROM tamarcado_compromissos WHERE usuario_id = ? ORDER BY data_hora_inicio ASC";
        List<Compromisso> lista = new ArrayList<>();

        try (Connection conn = ConexaoBanco.obterConexao();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setLong(1, usuarioId);
            try (ResultSet rs = stmt.executeQuery()) {

                while (rs.next()) {
                    lista.add(mapearCompromisso(rs));
                }
            }
        }
        return lista;
    }

    public Compromisso buscarPorId(Long id, Long usuarioId) throws SQLException {
        String sql = "SELECT id, usuario_id, categoria_id, titulo, descricao, data_hora_inicio, data_hora_fim, status, lembrete_antecedencia_minutos "
                   + "FROM tamarcado_compromissos WHERE id = ? AND usuario_id = ?";

        try (Connection conn = ConexaoBanco.obterConexao();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setLong(1, id);
            stmt.setLong(2, usuarioId);
            try (ResultSet rs = stmt.executeQuery()) {
                if (rs.next()) {
                    return mapearCompromisso(rs);
                }
            }
        }
        return null;
    }

    public void atualizar(Compromisso compromisso, Long usuarioId) throws SQLException {
        String sql = "UPDATE tamarcado_compromissos "
                   + "SET categoria_id = ?, titulo = ?, descricao = ?, data_hora_inicio = ?, data_hora_fim = ?, status = ?, lembrete_antecedencia_minutos = ? "
                   + "WHERE id = ? AND usuario_id = ?";

        try (Connection conn = ConexaoBanco.obterConexao();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setLong(1, compromisso.getCategoriaId());
            stmt.setString(2, compromisso.getTitulo());
            stmt.setString(3, compromisso.getDescricao());
            stmt.setTimestamp(4, compromisso.getDataHoraInicio() != null
                    ? Timestamp.valueOf(compromisso.getDataHoraInicio()) : null);
            stmt.setTimestamp(5, compromisso.getDataHoraFim() != null
                    ? Timestamp.valueOf(compromisso.getDataHoraFim()) : null);

            StatusCompromisso status = compromisso.getStatus() != null
                    ? compromisso.getStatus()
                    : StatusCompromisso.AGENDADO;
            stmt.setString(6, status.name());
            stmt.setInt(7, compromisso.getLembreteAntecedenciaMinutos());
            stmt.setLong(8, compromisso.getId());
            stmt.setLong(9, usuarioId);
            stmt.executeUpdate();
        }
    }

    private Compromisso mapearCompromisso(ResultSet rs) throws SQLException {
        Timestamp inicioTs = rs.getTimestamp("data_hora_inicio");
        Timestamp fimTs = rs.getTimestamp("data_hora_fim");

        Compromisso c = new Compromisso(
                rs.getLong("id"),
                rs.getLong("usuario_id"),
                rs.getLong("categoria_id"),
                rs.getString("titulo"),
                rs.getString("descricao"),
                inicioTs != null ? inicioTs.toLocalDateTime() : null,
                fimTs != null ? fimTs.toLocalDateTime() : null
        );

        c.setDescricao(rs.getString("descricao"));

        String statusStr = rs.getString("status");
        if (statusStr != null && !statusStr.isBlank()) {
            c.setStatus(StatusCompromisso.valueOf(statusStr));
        }
        c.setLembreteAntecedenciaMinutos(rs.getInt("lembrete_antecedencia_minutos"));
        return c;
    }

    public void excluir(Long id, Long usuarioId) throws SQLException {
        String sql = "DELETE FROM tamarcado_compromissos WHERE id = ? AND usuario_id = ?";

        try (Connection conn = ConexaoBanco.obterConexao();
            PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setLong(1, id);
            stmt.setLong(2, usuarioId);
            stmt.executeUpdate();
        }
    }
}