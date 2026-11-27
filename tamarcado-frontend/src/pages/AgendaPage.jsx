import { useCallback, useEffect, useState } from "react";
import BrandMark from "../components/BrandMark";
import CompromissoDetalhes from "../components/CompromissoDetalhes";
import CompromissoForm from "../components/CompromissoForm";
import CompromissoLista from "../components/CompromissoLista";
import {
  atualizarCompromisso,
  cancelarCompromisso,
  concluirCompromisso,
  criarCompromisso,
  listarCategorias,
  listarCompromissos,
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
  const [compromissoSelecionado, setCompromissoSelecionado] = useState(null);
  const [carregandoLista, setCarregandoLista] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [compromissoEmEdicao, setCompromissoEmEdicao] = useState(null);
  const [feedback, setFeedback] = useState("");
  const [erro, setErro] = useState("");
  const [categorias, setCategorias] = useState([]);
  const [carregandoCategorias, setCarregandoCategorias] = useState(true);
  const [permissaoNotificacao, setPermissaoNotificacao] = useState(obterPermissaoNotificacao);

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

  useEffect(() => {
    if (permissaoNotificacao !== "granted" || !usuarioLogado?.id) return;

    const chaveAvisosEnviados = `tamarcado.lembretes.enviados.${usuarioLogado.id}`;
    let avisosEnviados;
    try {
      const salvos = JSON.parse(localStorage.getItem(chaveAvisosEnviados) || "[]");
      if (!Array.isArray(salvos)) {
        throw new Error("Formato inválido");
      }
      avisosEnviados = new Set(salvos.map(String));
    } catch (erroHistorico) {
      console.error("Não foi possível ler o histórico local das notificações.", erroHistorico);
      return;
    }

    function verificarLembretes() {
      const agora = Date.now();

      compromissos.forEach((compromisso) => {
        const antecedencia = Number(compromisso.lembreteAntecedenciaMinutos);
        const inicio = new Date(compromisso.dataHoraInicio).getTime();
        const id = String(compromisso.id);
        const instanteLembrete = inicio - antecedencia * 60 * 1000;

        if (
          !compromisso.id ||
          compromisso.status === "CANCELADO" ||
          compromisso.status === "CONCLUIDO" ||
          !Number.isFinite(inicio) ||
          antecedencia <= 0 ||
          avisosEnviados.has(id) ||
          agora < instanteLembrete ||
          agora >= inicio
        ) {
          return;
        }

        try {
          const notificacao = new Notification("Compromisso chegando", {
            body: `${compromisso.titulo} começa em breve.`,
            tag: `tamarcado-compromisso-${id}`,
          });
          notificacao.onclick = () => {
            window.focus();
            notificacao.close();
          };
          avisosEnviados.add(id);
          localStorage.setItem(chaveAvisosEnviados, JSON.stringify([...avisosEnviados]));
        } catch {
          setErro("O navegador não conseguiu mostrar ou registrar uma notificação.");
          avisosEnviados.add(id);
        }
      });
    }

    const primeiraVerificacao = window.setTimeout(verificarLembretes, 0);
    const temporizador = window.setInterval(verificarLembretes, 15000);
    return () => {
      window.clearTimeout(primeiraVerificacao);
      window.clearInterval(temporizador);
    };
  }, [compromissos, permissaoNotificacao, usuarioLogado?.id]);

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
      setCompromissoSelecionado(null);
      setTelaAtual("lista");
    } catch (err) {
      setErro(err.message || "Falha ao excluir o compromisso.");
    }
  }

  const temLembretesAtivos = compromissos.some(
    (compromisso) =>
      Number(compromisso.lembreteAntecedenciaMinutos) > 0 &&
      compromisso.status !== "CANCELADO" &&
      compromisso.status !== "CONCLUIDO"
  );

  function abrirNovoCompromisso() {
    setErro("");
    setFeedback("");
    setCompromissoEmEdicao(null);
    setCompromissoSelecionado(null);
    setTelaAtual("novo");
  }

  function selecionarCompromisso(compromisso) {
    setErro("");
    setFeedback("");
    setCompromissoSelecionado(compromisso);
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

      {temLembretesAtivos && (
        <div role="status" className="notification-banner">
          {permissaoNotificacao === "granted" ? (
            "Notificações do navegador ativadas para seus lembretes."
          ) : permissaoNotificacao === "default" ? (
            <div className="notification-banner-content">
              <span>Ative as notificações para receber os lembretes no canto da tela.</span>
              <button
                type="button"
                onClick={ativarNotificacoes}
                className="button button--secondary button--compact"
              >
                Ativar notificações
              </button>
            </div>
          ) : (
            "Notificações indisponíveis ou bloqueadas. Confira as permissões do navegador e use o site em localhost ou HTTPS."
          )}
        </div>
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
              usuarioLogado={usuarioLogado}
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

        {telaAtual === "detalhes" && compromissoSelecionado && (
          <section className="agenda-view">
            <CompromissoDetalhes
              compromisso={compromissoSelecionado}
              categorias={categorias}
              onVoltar={() => setTelaAtual("lista")}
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