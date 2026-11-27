package com.tamarcado.daos;

import com.tamarcado.model.Categoria;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;

public class CategoriaDAO {

    public List<Categoria> listarTodas() throws SQLException {
        String sql = "SELECT id, nome FROM tamarcado_categorias ORDER BY nome";
        List<Categoria> categorias = new ArrayList<>();

        try (Connection conn = ConexaoBanco.obterConexao();
             PreparedStatement stmt = conn.prepareStatement(sql);
             ResultSet rs = stmt.executeQuery()) {

            while (rs.next()) {
                categorias.add(new Categoria(
                        rs.getLong("id"),
                        rs.getString("nome")
                ));
            }
        }

        return categorias;
    }

    public Categoria buscarPorId(Long id) throws SQLException {
        String sql = "SELECT id, nome FROM tamarcado_categorias WHERE id = ?";

        try (Connection conn = ConexaoBanco.obterConexao();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setLong(1, id);

            try (ResultSet rs = stmt.executeQuery()) {
                if (rs.next()) {
                    return new Categoria(
                            rs.getLong("id"),
                            rs.getString("nome")
                    );
                }
            }
        }

        return null;
    }
}