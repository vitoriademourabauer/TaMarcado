import { useEffect, useState } from "react";
import AuthScreen from "./components/AuthScreen";
import AgendaPage from "./pages/AgendaPage";
import { logoutUsuario, obterSessao } from "./services/api";

export default function App() {
  const [usuarioLogado, setUsuarioLogado] = useState(null);
  const [verificandoSessao, setVerificandoSessao] = useState(true);
  const [erroSessao, setErroSessao] = useState("");

  useEffect(() => {
    let ativo = true;
    localStorage.removeItem("tamarcado.usuario");

    obterSessao()
      .then((usuario) => {
        if (ativo) {
          setUsuarioLogado(usuario);
        }
      })
      .catch((err) => {
        if (ativo && err.status !== 401) {
          setErroSessao(err.message || "Não foi possível verificar a sessão.");
        }
      })
      .finally(() => {
        if (ativo) {
          setVerificandoSessao(false);
        }
      });

    return () => {
      ativo = false;
    };
  }, []);

  function handleAuthenticated(usuario) {
    setErroSessao("");
    setUsuarioLogado(usuario);
  }

  async function handleLogout() {
    try {
      await logoutUsuario();
      setErroSessao("");
      setUsuarioLogado(null);
    } catch (err) {
      setErroSessao(err.message || "Não foi possível encerrar a sessão.");
    }
  }

  if (verificandoSessao) {
    return <main className="p-4">Verificando sessão...</main>;
  }

  return (
    <>
      {erroSessao && (
        <div role="alert" className="m-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {erroSessao}
        </div>
      )}
      {usuarioLogado ? (
        <AgendaPage usuarioLogado={usuarioLogado} onLogout={handleLogout} />
      ) : (
        <AuthScreen onAuthenticated={handleAuthenticated} />
      )}
    </>
  );
}
