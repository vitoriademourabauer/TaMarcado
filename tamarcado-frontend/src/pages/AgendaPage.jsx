import { useCallback, useEffect, useRef, useState } from "react";
import BrandMark from "../components/BrandMark";
import CompromissoDetalhes from "../components/CompromissoDetalhes";
import CompromissoForm from "../components/CompromissoForm";
import CompromissoLista from "../components/CompromissoLista";
import NotificacoesPanel from "../components/NotificacoesPanel";
import {
  atualizarCompromisso,
  cancelarCompromisso,
  concluirCompromisso,
  criarCompromisso,
  listarCategorias,
  listarCompromissos,
  listarNotificacoes,
  marcarNotificacaoComoLida,
  removerNotificacao,
  excluirCompromisso,
} from "../services/api";

function obterPermissaoNotificacao() {
  if (typeof window === "undefined" || !window.isSecureContext || !("Notification" in window)) {
    return "indisponivel";
  }
  return Notification.permission;
}

export default function AgendaPage({ usuarioLogado, onLogout }) {
  const [compromissos, setCompromissos] = useState([]);
  const [instanteReferencia, setInstanteReferencia] = useState(0);
  const [telaAtual, setTelaAtual] = useState("inicio");
  const [telaDetalhesVoltar, setTelaDetalhesVoltar] = useState("lista");
  const [compromissoSelecionado, setCompromissoSelecionado] = useState(null);
  const [carregandoLista, setCarregandoLista] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [compromissoEmEdicao, setCompromissoEmEdicao] = useState(null);
  const [feedback, setFeedback] = useState("");
  const [erro, setErro] = useState("");
  const [categorias, setCategorias] = useState([]);
  const [carregandoCategorias, setCarregandoCategorias] = useState(true);
  const [permissaoNotificacao, setPermissaoNotificacao] = useState(obterPermissaoNotificacao);
  const [notificacoes, setNotificacoes] = useState([]);
  const [carregandoNotificacoes, setCarregandoNotificacoes] = useState(true);
  const [alertasDispensados, setAlertasDispensados] = useState(() => new Set());
  const notificacoesConhecidas = useRef(null);

  const carregarNotificacoes = useCallback(async () => {
    const dados = await listarNotificacoes();
    const lista = Array.isArray(dados) ? dados : [];
    const idsAtuais = new Set(lista.map((item) => String(item.id)));

    if (notificacoesConhecidas.current && permissaoNotificacao === "granted") {
      lista.forEach((item) => {
        const id = String(item.id);
        if (item.lida || notificacoesConhecidas.current.has(id)) return;

        try {
          const notificacao = new Notification(item.titulo, {
            body: item.mensagem,
            tag: `tamarcado-lembrete-${id}`,
            requireInteraction: true,
          });
          notificacao.onclick = () => {
            window.focus();
            setTelaAtual("notificacoes");
            void marcarNotificacaoComoLida(item.id)
            .then(() => {
              setNotificacoes((atuais) =>
                atuais.map((notificacaoAtual) =>
                  String(notificacaoAtual.id) === id
                    ? { ...notificacaoAtual, lida: true }
                    : notificacaoAtual,
                ),
              );
            })
              .catch((err) => setErro(err.message || "Não foi possível atualizar a notificação."));
            notificacao.close();
          };
        } catch {
          setErro("O navegador não conseguiu mostrar o alerta do lembrete.");
        }
      });
    }

    notificacoesConhecidas.current = idsAtuais;
    setNotificacoes(lista);
    setCarregandoNotificacoes(false);
    return lista;
  }, [permissaoNotificacao]);

  const carregarCompromissos = useCallback(async () => {
    setCarregandoLista(true);
    setErro("");
    try {
      const dados = await listarCompromissos();
      setCompromissos(Array.isArray(dados) ? dados : []);
      setInstanteReferencia(Date.now());
    } catch (err) {
      setErro(err.message || "Não foi possível carregar os compromissos.");
    } finally {
      setCarregandoLista(false);
    }
  }, []);

  useEffect(() => {
    carregarCompromissos();
  }, [carregarCompromissos]);

  useEffect(() => {
    let ativo = true;

    async function atualizarNotificacoes() {
      try {
        await carregarNotificacoes();
      } catch (err) {
        if (ativo) {
          setErro(err.message || "Não foi possível carregar as notificações.");
          setCarregandoNotificacoes(false);
        }
      }
    }

    atualizarNotificacoes();
    const temporizador = window.setInterval(atualizarNotificacoes, 15000);
    return () => {
      ativo = false;
      window.clearInterval(temporizador);
    };
  }, [carregarNotificacoes]);

  useEffect(() => {
    let ativo = true;

    listarCategorias()
      .then((dados) => {
        if (ativo) {
          setCategorias(Array.isArray(dados) ? dados : []);
        }
      })
      .catch((err) => {
        if (ativo) {
          setErro(err.message || "Não foi possível carregar as categorias.");
        }
      })
      .finally(() => {
        if (ativo) {
          setCarregandoCategorias(false);
        }
      });

    return () => {
      ativo = false;
    };
  }, []);

  useEffect(() => {
    if (!feedback) return;

    const temporizador = window.setTimeout(() => {
      setFeedback("");
    }, 4000);

    return () => window.clearTimeout(temporizador);
  }, [feedback]);

  async function ativarNotificacoes() {
    try {
      const permissao = await Notification.requestPermission();
      setPermissaoNotificacao(permissao);
      if (permissao === "denied") {
        setErro("As notificações foram bloqueadas. Altere a permissão do site nas configurações do navegador.");
      }
    } catch {
      setErro("Não foi possível solicitar permissão para notificações.");
    }
  }

  async function handleSalvarCompromisso(payload, idEdicao) {
    setSalvando(true);
    setErro("");
    setFeedback("");
    try {
      if (idEdicao) {
        await atualizarCompromisso(idEdicao, payload);
        setFeedback("Compromisso alterado com sucesso.");
        setCompromissoEmEdicao(null);
      } else {
        await criarCompromisso(payload);
        setFeedback("Compromisso criado com sucesso.");
      }
      await carregarCompromissos();
      setCompromissoSelecionado(null);
      setTelaAtual("lista");
      return true;
    } catch (err) {
      setErro(err.message || "Falha ao salvar o compromisso.");
      return false;
    } finally {
      setSalvando(false);
    }
  }

  async function handleCancelarCompromisso(id) {
    setErro("");
    setFeedback("");
    try {
      await cancelarCompromisso(id);
      setFeedback("Compromisso cancelado com sucesso.");
      if (compromissoEmEdicao?.id === id) {
        setCompromissoEmEdicao(null);
      }
      await carregarCompromissos();
      setCompromissoSelecionado(null);
      setTelaAtual("lista");
    } catch (err) {
      setErro(err.message || "Falha ao cancelar o compromisso.");
    }
  }

  async function handleConcluirCompromisso(id) {
    setErro("");
    setFeedback("");
    try {
      await concluirCompromisso(id);
      setFeedback("Compromisso marcado como concluído.");
      await carregarCompromissos();
      setCompromissoSelecionado((atual) =>
        atual?.id === id ? { ...atual, status: "CONCLUIDO" } : atual
      );
    } catch (err) {
      setErro(err.message || "Falha ao concluir o compromisso.");
    }
  }

  async function handleExcluirCompromisso(id) {
    const confirmado = window.confirm(
      "Excluir permanentemente este compromisso? Esta ação não pode ser desfeita."
    );

    if (!confirmado) return;

    setErro("");
    setFeedback("");

    try {
      await excluirCompromisso(id);
      setFeedback("Compromisso excluído permanentemente.");

      if (compromissoEmEdicao?.id === id) {
        setCompromissoEmEdicao(null);
      }

      await carregarCompromissos();
      try {
        await carregarNotificacoes();
      } catch (err) {
        setErro(err.message || "O compromisso foi excluído, mas não foi possível atualizar as notificações.");
      }
      setCompromissoSelecionado(null);
      setTelaAtual("lista");
    } catch (err) {
      setErro(err.message || "Falha ao excluir o compromisso.");
    }
  }

  async function handleMarcarNotificacaoComoLida(id) {
    setErro("");
    try {
      await marcarNotificacaoComoLida(id);
      await carregarNotificacoes();
    } catch (err) {
      setErro(err.message || "Não foi possível marcar a notificação como aberta.");
    }
  }

  async function handleRemoverNotificacao(id) {
    setErro("");
    try {
      await removerNotificacao(id);
      await carregarNotificacoes();
    } catch (err) {
      setErro(err.message || "Não foi possível remover a notificação.");
    }
  }

  function handleAbrirCompromissoDaNotificacao(notificacao) {
    if (carregandoLista) {
      setErro("A agenda ainda está carregando. Tente novamente em instantes.");
      return;
    }

    const compromisso = compromissos.find(
      (item) => String(item.id) === String(notificacao.compromissoId)
    );
    if (!compromisso) {
      setErro("O compromisso relacionado a esta notificação não está mais disponível.");
      return;
    }

    selecionarCompromisso(compromisso, "notificacoes");
    if (!notificacao.lida) {
      void handleMarcarNotificacaoComoLida(notificacao.id);
    }
  }

  const temLembretesAtivos = compromissos.some(
    (compromisso) =>
      Number(compromisso.lembreteAntecedenciaMinutos) > 0 &&
      compromisso.status !== "CANCELADO" &&
      compromisso.status !== "CONCLUIDO"
  );
  const notificacoesNaoLidas = notificacoes.filter((notificacao) => !notificacao.lida);
  const alertasVisiveis = notificacoesNaoLidas.filter(
    (notificacao) => !alertasDispensados.has(String(notificacao.id))
  );

  function abrirNovoCompromisso() {
    setErro("");
    setFeedback("");
    setCompromissoEmEdicao(null);
    setCompromissoSelecionado(null);
    setTelaAtual("novo");
  }

  function selecionarCompromisso(compromisso, telaAnterior = "lista") {
    setErro("");
    setFeedback("");
    setCompromissoSelecionado(compromisso);
    setTelaDetalhesVoltar(telaAnterior);
    setTelaAtual("detalhes");
  }

  function editarCompromisso(compromisso) {
    setErro("");
    setFeedback("");
    setCompromissoSelecionado(compromisso);
    setCompromissoEmEdicao(compromisso);
    setTelaAtual("novo");
  }

  function voltarDoFormulario() {
    setCompromissoEmEdicao(null);
    setTelaAtual(compromissoSelecionado ? "detalhes" : "inicio");
  }

  return (
    <div className="dashboard-page">
      <header className="topbar">
        <a className="brand-lockup" href="/" aria-label="TáMarcado início">
          <BrandMark />
          <span>Tá<span className="brand-accent">Marcado</span>!</span>
        </a>
        <div className="topbar-user">
          <button
            type="button"
            className="button button--secondary notification-center-trigger"
            onClick={() => setTelaAtual("notificacoes")}
            aria-label={`Notificações, ${notificacoesNaoLidas.length} não abertas`}
          >
            Notificações
            {notificacoesNaoLidas.length > 0 && (
              <span className="notification-count">{notificacoesNaoLidas.length}</span>
            )}
          </button>
          <span className="user-avatar" aria-hidden="true">{usuarioLogado?.nome?.charAt(0)?.toUpperCase() || "U"}</span>
          <span className="user-greeting">
            Olá, <strong>{usuarioLogado?.nome}</strong>
            <small>{usuarioLogado?.provedorLogin || "LOCAL"}</small>
          </span>
          <button type="button" className="button button--primary button--logout" onClick={onLogout}>
            <span aria-hidden="true">↪</span> Sair
          </button>
        </div>
      </header>

      {temLembretesAtivos && permissaoNotificacao !== "granted" && (
        <div role="status" className="notification-banner">
          {permissaoNotificacao === "default" ? (
            <div className="notification-banner-content">
              <span>A central salva seus lembretes. Ative os alertas do navegador neste dispositivo.</span>
              <button
                type="button"
                onClick={ativarNotificacoes}
                className="button button--secondary button--compact"
              >
                Ativar notificações
              </button>
            </div>
          ) : (
            "A central mantém seus lembretes; os alertas do navegador estão bloqueados neste dispositivo."
          )}
        </div>
      )}

      {alertasVisiveis.length > 0 && (
        <section className="reminder-alert-stack" aria-label="Lembretes não abertos" aria-live="polite">
          {alertasVisiveis.map((notificacao) => (
            <article className="reminder-alert" key={notificacao.id}>
              <div>
                <strong>{notificacao.titulo}</strong>
                <p>{notificacao.mensagem}</p>
              </div>
              <div className="reminder-alert__actions">
                <button
                  type="button"
                  className="button button--secondary button--small"
                  onClick={() => {
                    setTelaAtual("notificacoes");
                    void handleMarcarNotificacaoComoLida(notificacao.id);
                  }}
                >
                  Ver notificação
                </button>
                <button
                  type="button"
                  className="reminder-alert__dismiss"
                  onClick={() =>
                    setAlertasDispensados((atuais) => new Set(atuais).add(String(notificacao.id)))
                  }
                  aria-label={`Dispensar aviso: ${notificacao.titulo}`}
                >
                  ×
                </button>
              </div>
            </article>
          ))}
        </section>
      )}

      {erro && (
        <div role="alert" className="dashboard-message dashboard-message--error">
          {erro}
        </div>
      )}

      {feedback && (
        <div role="status" aria-live="polite" className="toast-success">
          <span>{feedback}</span>
          <button
            type="button"
            onClick={() => setFeedback("")}
            className="toast-success__close"
            aria-label="Fechar notificação"
          >
            ×
          </button>
        </div>
      )}

      <main className="agenda-screen">
        {telaAtual === "inicio" && (
          <section className="agenda-home">
            <div className="agenda-home-intro">
              <span className="agenda-eyebrow">SUA AGENDA</span>
              <h1>Olá, {usuarioLogado?.nome || "bem-vinda(o)"}!</h1>
              <p>O que você gostaria de fazer?</p>
            </div>
            <div className="agenda-home-actions">
              <button
                type="button"
                className="agenda-action-card"
                onClick={abrirNovoCompromisso}
              >
                <span className="agenda-action-icon" aria-hidden="true">＋</span>
                <span className="agenda-action-copy">
                  <strong>Novo compromisso</strong>
                  <small>Cadastre um compromisso na sua agenda.</small>
                </span>
                <span className="agenda-action-arrow" aria-hidden="true">›</span>
              </button>
              <button
                type="button"
                className="agenda-action-card"
                onClick={() => setTelaAtual("lista")}
              >
                <span className="agenda-action-icon" aria-hidden="true">☷</span>
                <span className="agenda-action-copy">
                  <strong>Ver compromissos</strong>
                  <small>Consulte seus compromissos por data e horário.</small>
                </span>
                <span className="agenda-action-arrow" aria-hidden="true">›</span>
              </button>
            </div>
          </section>
        )}

        {telaAtual === "novo" && (
          <section className="agenda-view">
            <div className="agenda-view-toolbar">
              <button
                type="button"
                className="button button--secondary button--compact"
                onClick={voltarDoFormulario}
              >
                ‹ Voltar
              </button>
            </div>
            <CompromissoForm
              compromissoEmEdicao={compromissoEmEdicao}
              categorias={categorias}
              carregandoCategorias={carregandoCategorias}
              onSalvar={handleSalvarCompromisso}
              onCancelarEdicao={voltarDoFormulario}
              salvando={salvando}
            />
          </section>
        )}

        {telaAtual === "lista" && (
          <section className="agenda-view">
            <div className="agenda-view-toolbar">
              <button
                type="button"
                className="button button--secondary button--compact"
                onClick={() => setTelaAtual("inicio")}
              >
                ‹ Voltar
              </button>
              <button
                type="button"
                className="button button--primary button--compact"
                onClick={abrirNovoCompromisso}
              >
                ＋ Novo compromisso
              </button>
            </div>
            <CompromissoLista
              compromissos={compromissos}
              instanteReferencia={instanteReferencia}
              carregando={carregandoLista}
              categorias={categorias}
              onSelecionar={selecionarCompromisso}
            />
          </section>
        )}

        {telaAtual === "notificacoes" && (
          <section className="agenda-view">
            <NotificacoesPanel
              notificacoes={notificacoes}
              carregando={carregandoNotificacoes}
              onVoltar={() => setTelaAtual("inicio")}
              onAbrirCompromisso={handleAbrirCompromissoDaNotificacao}
              onMarcarComoLida={handleMarcarNotificacaoComoLida}
              onRemover={handleRemoverNotificacao}
            />
          </section>
        )}

        {telaAtual === "detalhes" && compromissoSelecionado && (
          <section className="agenda-view">
            <CompromissoDetalhes
              compromisso={compromissoSelecionado}
              categorias={categorias}
              onVoltar={() => setTelaAtual(telaDetalhesVoltar)}
              onEditar={() => editarCompromisso(compromissoSelecionado)}
              onCancelar={() => handleCancelarCompromisso(compromissoSelecionado.id)}
              onConcluir={() => handleConcluirCompromisso(compromissoSelecionado.id)}
              onExcluir={() => handleExcluirCompromisso(compromissoSelecionado.id)}
            />
          </section>
        )}
      </main>
    </div>
  );
}