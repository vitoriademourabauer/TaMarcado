
function formatarDataHora(valor) {
  if (!valor) return "-";
  const data = new Date(valor);
  if (Number.isNaN(data.getTime())) return String(valor).replace("T", " ").slice(0, 16);
  return data.toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

export default function CompromissoLista({
  compromissos,
  carregando,
  onEditar,
  onCancelar,
  onExcluir,
}) {
  return (
    <div className="space-y-6">
      
      {/* Lista de compromissos */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Compromissos</h2>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
            {compromissos.length}
          </span>
        </div>

        {carregando ? (
          <p className="text-sm text-slate-500">Carregando compromissos...</p>
        ) : compromissos.length === 0 ? (
          <p className="text-sm text-slate-500">
            Nenhum compromisso cadastrado ainda. Crie o primeiro ao lado ou acima.
          </p>
        ) : (
          <ul className="space-y-3">
            {compromissos.map((item) => {
              const cancelado = item.status === "CANCELADO";
              return (
                <li
                  key={item.id}
                  className={`rounded-xl border p-4 ${
                    cancelado
                      ? "border-slate-200 bg-slate-50 opacity-75"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3
                        className={`font-semibold text-slate-900 ${
                          cancelado ? "line-through text-slate-500" : ""
                        }`}
                      >
                        {item.titulo}
                      </h3>

                      {item.descricao && (
                        <p className="mt-1 whitespace-pre-wrap text-sm text-slate-600">
                          {item.descricao}
                        </p>
                      )}

                      <p className="mt-1 text-xs text-slate-600">
                        {formatarDataHora(item.dataHoraInicio)} até{" "}
                        {formatarDataHora(item.dataHoraFim)}
                      </p>
                    </div>

                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        cancelado
                          ? "bg-red-100 text-red-700"
                          : "bg-emerald-100 text-emerald-700"
                      }`}
                    >
                      {item.status || "AGENDADO"}
                    </span>
                  </div>

                  <div className="mt-3 flex gap-2 border-t border-slate-100 pt-3">
                    {!cancelado && (
                      <>
                        <button
                          type="button"
                          onClick={() => onEditar(item)}
                          className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          Alterar
                        </button>

                        <button
                          type="button"
                          onClick={() => onCancelar(item.id)}
                          className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100"
                        >
                          Cancelar compromisso
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => onExcluir(item.id)}
                      className="rounded-lg border border-red-300 bg-red-100 px-3 py-1.5 text-xs font-medium text-red-800 hover:bg-red-200"
                    >
                      Excluir
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}