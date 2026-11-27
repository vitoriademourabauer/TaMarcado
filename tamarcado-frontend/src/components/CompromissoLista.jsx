const CORES_EVENTO = ["blue", "green", "purple", "orange", "cyan"];

function formatarHorario(inicioValor, fimValor) {
  const inicio = new Date(inicioValor);
  const fim = new Date(fimValor);
  return `${inicio.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })} – ${fim.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`;
}

function formatarStatus(status) {
  if (status === "CANCELADO") return "Cancelado";
  if (status === "AGENDADO") return "Agendado";
  if (status === "CONCLUIDO") return "Concluído";
  return status || "Agendado";
}

export default function CompromissoLista({
  compromissos,
  instanteReferencia,
  carregando,
  categorias,
  onSelecionar,
}) {
  const compromissosOrdenados = [...compromissos].sort((a, b) => {
    const inicioA = new Date(a.dataHoraInicio).getTime();
    const inicioB = new Date(b.dataHoraInicio).getTime();
    const dataValidaA = Number.isFinite(inicioA);
    const dataValidaB = Number.isFinite(inicioB);
    if (dataValidaA !== dataValidaB) return dataValidaA ? -1 : 1;
    if (!dataValidaA) return 0;

    const futuroA = inicioA >= instanteReferencia;
    const futuroB = inicioB >= instanteReferencia;
    if (futuroA !== futuroB) return futuroA ? -1 : 1;
    return futuroA ? inicioA - inicioB : inicioB - inicioA;
  });

  return (
    <section className="panel appointment-list-panel">
      <div className="panel-heading">
        <div className="panel-title">
          <h2>Compromissos</h2>
        </div>
        <span className="count-badge">{compromissosOrdenados.length}</span>
      </div>

      <div className="appointment-list">
        {carregando ? (
          <p className="empty-state">Carregando compromissos...</p>
        ) : compromissosOrdenados.length === 0 ? (
          <p className="empty-state">Nenhum compromisso cadastrado.</p>
        ) : (
          compromissosOrdenados.map((item) => {
            const categoriaIndex = categorias.findIndex((categoria) => categoria.id === item.categoriaId);
            const cor = CORES_EVENTO[(categoriaIndex >= 0 ? categoriaIndex : 0) % CORES_EVENTO.length];
            const dataHora = new Date(item.dataHoraInicio);

            return (
              <article
                className={`appointment-list-item${item.status === "CANCELADO" ? " appointment-list-item--cancelled" : ""}`}
                key={item.id}
              >
                <button
                  type="button"
                  className="appointment-list-item__button"
                  onClick={() => onSelecionar(item)}
                >
                  <span className={`category-dot category-dot--${cor}`} aria-hidden="true" />
                  <span className="appointment-list-item__content">
                    <strong>{item.titulo}</strong>
                    <span className="appointment-list-item__meta">
                      {dataHora.toLocaleDateString("pt-BR", {
                        weekday: "short",
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                      }).replace(".", "")}
                      {" · "}
                      {formatarHorario(item.dataHoraInicio, item.dataHoraFim)}
                    </span>
                  </span>
                  <span className={`appointment-status${item.status === "CANCELADO" ? " appointment-status--cancelled" : item.status === "CONCLUIDO" ? " appointment-status--completed" : ""}`}>
                    {formatarStatus(item.status)}
                  </span>
                </button>
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
