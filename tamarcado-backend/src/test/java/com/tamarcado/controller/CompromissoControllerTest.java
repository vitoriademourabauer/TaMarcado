package com.tamarcado.controller;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.tamarcado.model.Categoria;
import com.tamarcado.model.Compromisso;
import com.tamarcado.daos.NotificacaoLembreteDAO;
import com.tamarcado.model.StatusCompromisso;
import com.tamarcado.model.Usuario;
import com.tamarcado.repositories.CategoriaRepository;
import com.tamarcado.repositories.CompromissoRepository;
import com.tamarcado.repositories.UsuarioRepository;
import com.tamarcado.service.FeriadoService;
import com.tamarcado.service.UsuarioService;
import com.tamarcado.model.NotificacaoLembrete;
import jakarta.servlet.http.HttpServletRequest;
import java.time.LocalDateTime;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.web.server.ResponseStatusException;

class CompromissoControllerTest {

    private final CompromissoRepository compromissoRepository = mock(CompromissoRepository.class);
    private final UsuarioRepository usuarioRepository = mock(UsuarioRepository.class);
    private final UsuarioService usuarioService = mock(UsuarioService.class);
    private final NotificacaoLembreteDAO notificacaoLembreteDAO = mock(NotificacaoLembreteDAO.class);
    private final FeriadoService feriadoService = mock(FeriadoService.class);
    private final CategoriaRepository categoriaRepository = mock(CategoriaRepository.class);

    private CompromissoController controller;

    @BeforeEach
    void setUp() {
        controller = new CompromissoController(
                compromissoRepository,
                usuarioRepository,
                usuarioService,
                notificacaoLembreteDAO,
                feriadoService,
                categoriaRepository
        );
    }

    @Test
    void listaCompromissosDoUsuarioDaSessao() throws Exception {
        Long usuarioId = 12L;
        List<Compromisso> esperados = List.of(new Compromisso());
        when(compromissoRepository.listarPorUsuarioId(usuarioId)).thenReturn(esperados);

        List<Compromisso> resultado = controller.listar(requisicaoAutenticada(usuarioId));

        assertSame(esperados, resultado);
        verify(compromissoRepository).listarPorUsuarioId(usuarioId);
    }

    @Test
    void listaNotificacoesDoUsuarioDaSessao() throws Exception {
        Long usuarioId = 12L;
        List<NotificacaoLembrete> esperadas = List.of(new NotificacaoLembrete());
        when(notificacaoLembreteDAO.listarPorUsuarioId(usuarioId)).thenReturn(esperadas);

        List<NotificacaoLembrete> resultado = controller.listarNotificacoes(requisicaoAutenticada(usuarioId));

        assertSame(esperadas, resultado);
        verify(notificacaoLembreteDAO).listarPorUsuarioId(usuarioId);
    }

    @Test
    void marcaNotificacaoComoLidaParaUsuarioAutenticado() throws Exception {
        controller.marcarNotificacaoComoLida(73L, requisicaoAutenticada(12L));

        verify(notificacaoLembreteDAO).marcarComoLida(73L, 12L);
    }

    @Test
    void removeNotificacaoDoUsuarioAutenticado() throws Exception {
        controller.removerNotificacao(73L, requisicaoAutenticada(12L));

        verify(notificacaoLembreteDAO).remover(73L, 12L);
    }

    @Test
    void recusaListagemSemSessao() {
        ResponseStatusException erro = assertThrows(
                ResponseStatusException.class,
                () -> controller.listar(new MockHttpServletRequest())
        );

        assertEquals(HttpStatus.UNAUTHORIZED.value(), erro.getStatusCode().value());
        verifyNoInteractions(compromissoRepository);
    }

    @Test
    void criaCompromissoComUsuarioDaSessaoEmVezDoIdEnviadoNoCorpo() throws Exception {
        Long usuarioIdAutenticado = 12L;
        Usuario usuario = new Usuario();
        usuario.setId(usuarioIdAutenticado);
        when(usuarioRepository.buscarPorId(usuarioIdAutenticado)).thenReturn(usuario);
        when(categoriaRepository.buscarPorId(3L)).thenReturn(new Categoria(3L, "Pessoal"));
        when(compromissoRepository.salvar(any(Compromisso.class)))
                .thenAnswer(invocacao -> invocacao.getArgument(0));

        LocalDateTime inicio = LocalDateTime.now().plusDays(2);
        Compromisso novo = new Compromisso(
                null,
                999L,
                3L,
                "Consulta",
                null,
                inicio,
                inicio.plusHours(1)
        );
        novo.setLembreteAntecedenciaMinutos(15);

        Compromisso salvo = controller.criar(novo, requisicaoAutenticada(usuarioIdAutenticado));

        assertEquals(usuarioIdAutenticado, salvo.getUsuarioId());
        assertEquals(15, salvo.getLembreteAntecedenciaMinutos());
        verify(compromissoRepository).salvar(novo);
    }

    @Test
    void naoEncontraCompromissoDeOutroUsuarioParaEdicao() throws Exception {
        Long usuarioId = 12L;
        when(compromissoRepository.buscarPorId(44L, usuarioId)).thenReturn(null);

        ResponseStatusException erro = assertThrows(
                ResponseStatusException.class,
                () -> controller.atualizar(
                        44L,
                        new Compromisso(),
                        requisicaoAutenticada(usuarioId)
                )
        );

        assertEquals(HttpStatus.NOT_FOUND.value(), erro.getStatusCode().value());
        verify(compromissoRepository).buscarPorId(44L, usuarioId);
    }

    @Test
    void concluiCompromissoDoUsuarioAutenticado() throws Exception {
        Long usuarioId = 12L;
        Compromisso compromisso = new Compromisso(
                44L, usuarioId, 3L, "Consulta", null,
                LocalDateTime.now().plusDays(1), LocalDateTime.now().plusDays(1).plusHours(1)
        );
        when(compromissoRepository.buscarPorId(44L, usuarioId)).thenReturn(compromisso);

        controller.concluir(44L, requisicaoAutenticada(usuarioId));

        assertEquals(StatusCompromisso.CONCLUIDO, compromisso.getStatus());
        verify(compromissoRepository).atualizar(compromisso, usuarioId);
    }

    @Test
    void recusaAntecedenciaDeLembreteNegativa() {
        Compromisso novo = new Compromisso();
        novo.setLembreteAntecedenciaMinutos(-1);

        ResponseStatusException erro = assertThrows(
                ResponseStatusException.class,
                () -> controller.criar(novo, requisicaoAutenticada(12L))
        );

        assertEquals(HttpStatus.BAD_REQUEST.value(), erro.getStatusCode().value());
        verifyNoInteractions(compromissoRepository);
    }

    @Test
    void recusaLembreteComAntecedenciaMaiorQueTempoAteInicio() throws Exception {
        Long usuarioId = 12L;
        when(categoriaRepository.buscarPorId(3L)).thenReturn(new Categoria(3L, "Pessoal"));

        LocalDateTime inicio = LocalDateTime.now().plusMinutes(4);
        Compromisso novo = new Compromisso(
                null, usuarioId, 3L, "Consulta", null, inicio, inicio.plusHours(1)
        );
        novo.setLembreteAntecedenciaMinutos(5);

        ResponseStatusException erro = assertThrows(
                ResponseStatusException.class,
                () -> controller.criar(novo, requisicaoAutenticada(usuarioId))
        );

        assertEquals(HttpStatus.BAD_REQUEST.value(), erro.getStatusCode().value());
        verifyNoInteractions(compromissoRepository);
    }

    private HttpServletRequest requisicaoAutenticada(Long usuarioId) {
        MockHttpServletRequest request = new MockHttpServletRequest();
        MockHttpSession session = new MockHttpSession();
        session.setAttribute("usuarioId", usuarioId);
        request.setSession(session);
        return request;
    }
}
