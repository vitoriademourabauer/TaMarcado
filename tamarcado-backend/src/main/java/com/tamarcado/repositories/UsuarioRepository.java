package com.tamarcado.repositories;

import com.tamarcado.daos.UsuarioDAO;
import com.tamarcado.model.Usuario;
import java.sql.SQLException;

public class UsuarioRepository {

    private final UsuarioDAO usuarioDAO;

    public UsuarioRepository(UsuarioDAO usuarioDAO) {
        this.usuarioDAO = usuarioDAO;
    }

    public Usuario buscarPorId(Long id) throws SQLException {
        return usuarioDAO.buscarUsuarioPorId(id);
    }

    public Usuario buscarPorEmail(String email) throws SQLException {
        return usuarioDAO.buscarPorEmail(email);
    }

    public Usuario buscarPorGoogleSub(String googleSub) throws SQLException {
        return usuarioDAO.buscarPorGoogleSub(googleSub);
    }
    
    public Usuario cadastrar(Usuario usuario) throws SQLException {
        return usuarioDAO.cadastrarUsuario(usuario);
    }
}