package com.tamarcado.model;

import java.time.LocalDateTime;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import org.junit.jupiter.api.Test;

/** Testes unitarios das regras de estado e validacao do compromisso. */
public class CompromissoTest {
    private final LocalDateTime inicio =  LocalDateTime.now().plusHours(2).withSecond(0).withNano(0);
    private final LocalDateTime fim = inicio.plusHours(1);

    @Test
    public void aceitaIntervaloValido() {
        Compromisso.validar("Consulta", inicio, fim);
    }

    @Test
    public void rejeitaTituloVazioEHorariosInvalidos() {
        assertThrows(IllegalArgumentException.class, () -> Compromisso.validar("  ", inicio, fim));
        assertThrows(IllegalArgumentException.class, () -> Compromisso.validar("Consulta", inicio, inicio));
        assertThrows(IllegalArgumentException.class, () -> Compromisso.validar("Consulta", null, fim));
    }

    @Test
    public void cancelarMudaEstadoEImpedeAlteracaoPosterior() {
        Compromisso compromisso = new Compromisso(1L, 2L, 3L, "Consulta", null, inicio, fim);

        compromisso.cancelar();

        assertEquals(StatusCompromisso.CANCELADO, compromisso.getStatus());
        assertThrows(IllegalStateException.class, () -> compromisso.alterar("Outro", inicio, fim));
        assertThrows(IllegalStateException.class, compromisso::cancelar);
    }

    @Test
    public void alterarAtualizaDadosEEstado() {
        Compromisso compromisso = new Compromisso(1L, 2L, 3L, "Consulta", null, inicio, fim);

        compromisso.alterar("  Retorno  ", inicio.plusDays(1), fim.plusDays(1));

        assertEquals("Retorno", compromisso.getTitulo());
        assertEquals(StatusCompromisso.ALTERADO, compromisso.getStatus());
    }

    @Test
    public void concluirMudaEstadoEImpedeAlteracaoOuCancelamentoPosterior() {
        Compromisso compromisso = new Compromisso(1L, 2L, 3L, "Consulta", null, inicio, fim);

        compromisso.concluir();

        assertEquals(StatusCompromisso.CONCLUIDO, compromisso.getStatus());
        assertThrows(IllegalStateException.class, () -> compromisso.alterar("Outro", inicio, fim));
        assertThrows(IllegalStateException.class, compromisso::cancelar);
        assertThrows(IllegalStateException.class, compromisso::concluir);
    }

    @Test
    public void compromissoCanceladoNaoPodeSerConcluido() {
        Compromisso compromisso = new Compromisso(1L, 2L, 3L, "Consulta", null, inicio, fim);
        compromisso.cancelar();

        assertThrows(IllegalStateException.class, compromisso::concluir);
    }
}
