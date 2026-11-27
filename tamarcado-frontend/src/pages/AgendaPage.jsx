import { useCallback, useEffect, useState } from "react";
import CompromissoForm from "../components/CompromissoForm";
import CompromissoLista from "../components/CompromissoLista";
import {
  atualizarCompromisso,
  cancelarCompromisso,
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
    } catch (err) {
      setErro(err.message || "Falha ao cancelar o compromisso.");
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
    } catch (err) {
      setErro(err.message || "Falha ao excluir o compromisso.");
    }
  }

  const temLembretesAtivos = compromissos.some(
    (compromisso) =>
      Number(compromisso.lembreteAntecedenciaMinutos) > 0 &&
      compromisso.status !== "CANCELADO"
  );

  return (
    <div className="mx-auto min-h-screen max-w-5xl p-4">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-slate-900">TaMarcado!</h1>
          <p className="text-sm text-slate-600">
            Olá, <strong>{usuarioLogado?.nome}</strong> ({usuarioLogado?.email}) • Provedor:{" "}
            <strong>{usuarioLogado?.provedorLogin || "LOCAL"}</strong>
          </p>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="rounded-lg border border-slate-300 px-3.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Sair
        </button>
      </header>

      {temLembretesAtivos && (
        <div role="status" className="mb-4 rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900">
          {permissaoNotificacao === "granted" ? (
            "Notificações do navegador ativadas para seus lembretes."
          ) : permissaoNotificacao === "default" ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>Ative as notificações para receber os lembretes no canto da tela.</span>
              <button
                type="button"
                onClick={ativarNotificacoes}
                className="rounded-lg bg-blue-700 px-3 py-1.5 font-medium text-white hover:bg-blue-800"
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
        <div role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <CompromissoForm
            usuarioLogado={usuarioLogado}
            compromissoEmEdicao={compromissoEmEdicao}
            categorias={categorias}
            carregandoCategorias={carregandoCategorias}
            onSalvar={handleSalvarCompromisso}
            onCancelarEdicao={() => setCompromissoEmEdicao(null)}
            salvando={salvando}
          />
        </div>

        <div className="lg:col-span-7">
          <CompromissoLista
            compromissos={compromissos}
            carregando={carregandoLista}
            categorias={categorias}
            onEditar={(item) => {
              setFeedback("");
              setErro("");
              setCompromissoEmEdicao(item);
            }}
            onCancelar={handleCancelarCompromisso}
            onExcluir={handleExcluirCompromisso}
          />
        </div>
      </div>
    </div>
  );
}