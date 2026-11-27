function formatarDataHora(valor) {
  const data = new Date(valor);
  return `${data.toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  })} às ${data.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`;
}

function formatarAntecedencia(valor) {
  const minutos = Number(valor);
  if (!minutos) return "Sem lembrete";
  if (minutos === 60) return "1 hora antes";
  if (minutos % 60 === 0) return `${minutos / 60} horas antes`;
  return `${minutos} minutos antes`;
}

function formatarStatus(status) {
  if (status === "CANCELADO") return "Cancelado";
  if (status === "AGENDADO") return "Agendado";
  if (status === "CONCLUIDO") return "Concluído";
  return status || "Agendado";
}

export default function CompromissoDetalhes({
  compromisso,
  categorias,
  onVoltar,
  onEditar,
  onCancelar,
  onConcluir,
  onExcluir,
}) {
  const categoria = categorias.find((item) => item.id === compromisso.categoriaId);
  const cancelado = compromisso.status === "CANCELADO";
  const concluido = compromisso.status === "CONCLUIDO";

  return (
    <section className="panel commitment-details-panel">
      <div className="panel-heading">
        <div className="panel-title">
          <h2>Detalhes do compromisso</h2>
        </div>
        <button type="button" className="button button--secondary button--compact" onClick={onVoltar}>
          Voltar
        </button>
      </div>

      <div className="commitment-details">
        <div className="commitment-details__title">
          <h3>{compromisso.titulo}</h3>
          <span className={`appointment-status${cancelado ? " appointment-status--cancelled" : concluido ? " appointment-status--completed" : ""}`}>
            {formatarStatus(compromisso.status)}
          </span>
        </div>

        <dl className="commitment-details__grid">
          <div>
            <dt>Início</dt>
            <dd>{formatarDataHora(compromisso.dataHoraInicio)}</dd>
          </div>
          <div>
            <dt>Fim</dt>
            <dd>{formatarDataHora(compromisso.dataHoraFim)}</dd>
          </div>
          <div>
            <dt>Categoria</dt>
            <dd>{categoria?.nome || "Sem categoria"}</dd>
          </div>
          <div>
            <dt>Lembrete</dt>
            <dd>{formatarAntecedencia(compromisso.lembreteAntecedenciaMinutos)}</dd>
          </div>
        </dl>

        <div className="commitment-details__description">
          <h4>Descrição</h4>
          <p>{compromisso.descricao?.trim() || "Sem descrição."}</p>
        </div>

        <div className="commitment-details__actions">
          {!cancelado && !concluido && (
            <>
              <button type="button" className="button button--primary" onClick={onConcluir}>
                Marcar como concluído
              </button>
              <button type="button" className="button button--secondary" onClick={onEditar}>
                Editar
              </button>
              <button type="button" className="button button--danger" onClick={onCancelar}>
                Cancelar compromisso
              </button>
            </>
          )}
          <button type="button" className="button button--danger" onClick={onExcluir}>
            Excluir
          </button>
        </div>
      </div>
    </section>
  );
}
