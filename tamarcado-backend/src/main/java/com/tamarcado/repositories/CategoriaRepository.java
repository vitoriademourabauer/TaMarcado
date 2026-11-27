package com.tamarcado.repositories;

import com.tamarcado.daos.CategoriaDAO;
import com.tamarcado.model.Categoria;
import java.sql.SQLException;
import java.util.List;

public class CategoriaRepository {

    private final CategoriaDAO categoriaDAO;

    public CategoriaRepository(CategoriaDAO categoriaDAO) {
        this.categoriaDAO = categoriaDAO;
    }

    public List<Categoria> listarTodas() throws SQLException {
        return categoriaDAO.listarTodas();
    }

    public Categoria buscarPorId(Long id) throws SQLException {
        return categoriaDAO.buscarPorId(id);
    }
}