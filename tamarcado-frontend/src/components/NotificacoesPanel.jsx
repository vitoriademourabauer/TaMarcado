function formatarDataHora(valor) {
  const data = new Date(valor);
  if (!Number.isFinite(data.getTime())) return "Horário indisponível";
  return data.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function NotificacoesPanel({
  notificacoes,
  carregando,
  onVoltar,
  onAbrirCompromisso,
  onMarcarComoLida,
  onRemover,
}) {
  const naoLidas = notificacoes.filter((notificacao) => !notificacao.lida).length;

  return (
    <section className="panel reminder-center">
      <div className="panel-heading">
        <div className="panel-title">
          <h2>Notificações</h2>
        </div>
        <div className="reminder-center__heading-actions">
          <span className="count-badge">{naoLidas} não abertas</span>
          <button type="button" className="button button--secondary button--compact" onClick={onVoltar}>
            Voltar
          </button>
        </div>
      </div>

      <div className="reminder-center__list">
        {carregando ? (
          <p className="empty-state">Carregando notificações...</p>
        ) : notificacoes.length === 0 ? (
          <p className="empty-state">Você ainda não tem lembretes.</p>
        ) : (
          notificacoes.map((notificacao) => (
            <article
              className={`reminder-item${notificacao.lida ? "" : " reminder-item--unread"}`}
              key={notificacao.id}
            >
              <button
                type="button"
                className="reminder-item__open"
                onClick={() => onAbrirCompromisso(notificacao)}
                aria-label={`Abrir compromisso relacionado a ${notificacao.titulo}`}
              >
                <div className="reminder-item__title">
                  <strong>{notificacao.titulo}</strong>
                  {!notificacao.lida && <span className="reminder-unread-dot" aria-label="Não aberta" />}
                </div>
                <span className="reminder-item__message">{notificacao.mensagem}</span>
                <time dateTime={notificacao.criadaEm}>{formatarDataHora(notificacao.criadaEm)}</time>
              </button>
              <div className="reminder-item__actions">
                {notificacao.lida ? (
                  <span className="reminder-item__read-label">Aberta</span>
                ) : (
                  <button
                    type="button"
                    className="button button--secondary button--small"
                    onClick={() => onMarcarComoLida(notificacao.id)}
                  >
                    Marcar como aberta
                  </button>
                )}
                <button
                  type="button"
                  className="button button--danger button--small"
                  onClick={() => onRemover(notificacao.id)}
                >
                  Remover
                </button>
              </div>
            </article>
          ))
        )}
      </div>
    </section>
  );
}
