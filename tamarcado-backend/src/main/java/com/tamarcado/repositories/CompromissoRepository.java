package com.tamarcado.repositories;

import com.tamarcado.daos.CompromissoDAO;
import com.tamarcado.model.Compromisso;
import java.sql.SQLException;
import java.util.List;

public class CompromissoRepository {

    private final CompromissoDAO compromissoDAO;

    public CompromissoRepository(CompromissoDAO compromissoDAO) {
        this.compromissoDAO = compromissoDAO;
    }

    public Compromisso salvar(Compromisso compromisso) throws SQLException {
        return compromissoDAO.inserir(compromisso);
    }

    public List<Compromisso> listarPorUsuarioId(Long usuarioId) throws SQLException {
        return compromissoDAO.listarPorUsuarioId(usuarioId);
    }

    public Compromisso buscarPorId(Long id, Long usuarioId) throws SQLException {
        return compromissoDAO.buscarPorId(id, usuarioId);
    }

    public void atualizar(Compromisso compromisso, Long usuarioId) throws SQLException {
        compromissoDAO.atualizar(compromisso, usuarioId);
    }

    public void excluir(Long id, Long usuarioId) throws SQLException {
        compromissoDAO.excluir(id, usuarioId);
    }
}