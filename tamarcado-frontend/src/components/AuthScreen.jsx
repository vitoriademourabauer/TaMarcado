import { useState } from "react";
import { GoogleLogin } from "@react-oauth/google";
import { cadastrarUsuario, cadastrarUsuarioGoogle, loginUsuario } from "../services/api";

export default function AuthScreen({ onAuthenticated }) {
  // "login" na tela inicial; vira "register" ao clicar em "Se cadastrar"
  const [modoTela, setModoTela] = useState("login");

  // "LOCAL" ou "GOOGLE" tanto no login quanto no cadastro
  const [provedor, setProvedor] = useState("LOCAL");

  // Campos de Login LOCAL
  const [loginEmail, setLoginEmail] = useState("");
  const [loginSenha, setLoginSenha] = useState("");

  // Token retornado pelo Google quando escolhe conta no modo Cadastro com Google
  const [googleIdTokenCadastro, setGoogleIdTokenCadastro] = useState("");
  const [googleContaSelecionada, setGoogleContaSelecionada] = useState("");

  // Campos de Cadastro
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");

  const [mensagem, setMensagem] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  function limparFeedback() {
    setMensagem("");
    setErro("");
  }

  function limparSelecaoGoogleCadastro() {
    setGoogleIdTokenCadastro("");
    setGoogleContaSelecionada("");
  }

  function irParaCadastro() {
    limparFeedback();
    limparSelecaoGoogleCadastro();
    setModoTela("register");
    setProvedor("LOCAL");
  }

  function voltarParaLogin() {
    limparFeedback();
    limparSelecaoGoogleCadastro();
    setModoTela("login");
    setProvedor("LOCAL");
  }

  function decodificarJwtPayload(token) {
    try {
      const partePayload = token.split(".")[1];
      const base64 = partePayload.replace(/-/g, "+").replace(/_/g, "/");
      const json = decodeURIComponent(
        atob(base64)
          .split("")
          .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
          .join("")
      );
      return JSON.parse(json);
    } catch {
      return null;
    }
  }

  async function handleGoogleLoginSuccess(credentialResponse) {
    limparFeedback();
    const idToken = credentialResponse?.credential;
    if (!idToken) {
      setErro("Não foi possível obter o token do Google.");
      return;
    }

    setCarregando(true);
    try {
      const usuario = await loginUsuario({
        provedorLogin: "GOOGLE",
        idToken,
      });
      setMensagem(`Bem-vindo(a), ${usuario.nome}!`);
      if (onAuthenticated) {
        onAuthenticated(usuario);
      }
    } catch (err) {
      if (err.status === 404) {
        setErro("Conta Google não cadastrada. Clique em 'Se cadastrar' logo abaixo para criar sua conta.");
      } else {
        setErro(err.message || "Falha ao autenticar com o Google.");
      }
    } finally {
      setCarregando(false);
    }
  }

  function handleGoogleCadastroSuccess(credentialResponse) {
    limparFeedback();
    const idToken = credentialResponse?.credential;
    if (!idToken) {
      setErro("Não foi possível obter os dados da conta Google.");
      return;
    }

    const payloadJwt = decodificarJwtPayload(idToken);
    setGoogleIdTokenCadastro(idToken);
    if (payloadJwt?.name && !nome.trim()) {
      setNome(payloadJwt.name);
    }
    if (payloadJwt?.email && !email.trim()) {
      setEmail(payloadJwt.email);
    }
    setGoogleContaSelecionada(payloadJwt?.email || "Conta Google conectada");
    setMensagem("Conta Google conectada! Complete seus dados e clique em Concluir cadastro.");
  }

  async function handleLoginLocal(e) {
    e.preventDefault();
    limparFeedback();
    setCarregando(true);

    try {
      const usuario = await loginUsuario({
        email: loginEmail.trim(),
        senha: loginSenha,
        provedorLogin: "LOCAL",
      });
      setMensagem(`Bem-vindo(a), ${usuario.nome}!`);
      if (onAuthenticated) {
        onAuthenticated(usuario);
      }
    } catch (err) {
      if (err.status === 404) {
        setErro("E-mail não cadastrado. Clique em 'Se cadastrar' logo abaixo para criar sua conta.");
      } else {
        setErro(err.message || "Falha ao autenticar. Verifique seus dados.");
      }
    } finally {
      setCarregando(false);
    }
  }

  async function handleCadastro(e) {
    e.preventDefault();
    limparFeedback();

    if (provedor === "GOOGLE" && !googleIdTokenCadastro) {
      setErro("Clique no botão do Google acima para selecionar sua conta antes de concluir o cadastro.");
      return;
    }

    setCarregando(true);

    try {
      const criado = provedor === "GOOGLE"
        ? await cadastrarUsuarioGoogle({
            idToken: googleIdTokenCadastro,
          })
        : await cadastrarUsuario({
            nome: nome.trim(),
            email: email.trim(),
            senha,
            provedorLogin: "LOCAL",
          });

      setMensagem(`Cadastro realizado com sucesso para ${criado.nome}! Agora você já pode entrar.`);
      limparSelecaoGoogleCadastro();
      setModoTela("login");
      setProvedor(provedor);
      setLoginEmail(criado.email);
      setLoginSenha("");
    }
    catch (err) {
      if (err.status === 409) {
        setErro("Este e-mail já está cadastrado. Faça login para acessar.");
      } else {
        setErro(err.message || "Não foi possível concluir o cadastro.");
      }
    } finally {
      setCarregando(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center p-4">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <header className="mb-6 text-center">
          <h1 className="text-2xl font-bold text-slate-900">TaMarcado!</h1>
          <p className="mt-1 text-sm text-slate-600">
            {modoTela === "login"
              ? "Entre com sua conta ou cadastre-se para organizar seus compromissos."
              : "Escolha como deseja criar sua conta no TaMarcado!."}
          </p>
        </header>

        {erro && (
          <div role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {erro}
          </div>
        )}

        {mensagem && (
          <div role="status" className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">
            {mensagem}
          </div>
        )}

        {modoTela === "login" ? (
          <div>
            <div className="mb-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => {
                  limparFeedback();
                  setProvedor("LOCAL");
                }}
                className={`rounded-lg py-2 text-sm font-medium ${
                  provedor === "LOCAL" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
                }`}
              >
                Login normal
              </button>
              <button
                type="button"
                onClick={() => {
                  limparFeedback();
                  setProvedor("GOOGLE");
                }}
                className={`rounded-lg py-2 text-sm font-medium ${
                  provedor === "GOOGLE" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
                }`}
              >
                Entrar com Google
              </button>
            </div>

            {provedor === "LOCAL" ? (
              <form onSubmit={handleLoginLocal} className="space-y-4">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">E-mail</label>
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="voce@exemplo.com"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">Senha</label>
                  <input
                    type="password"
                    required
                    value={loginSenha}
                    onChange={(e) => setLoginSenha(e.target.value)}
                    placeholder="Sua senha"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <button
                  type="submit"
                  disabled={carregando}
                  className="w-full rounded-lg bg-slate-900 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                >
                  {carregando ? "Entrando..." : "Entrar"}
                </button>
              </form>
            ) : (
              <div className="flex flex-col items-center space-y-3 py-2">
                <p className="text-center text-sm text-slate-600">
                  Selecione sua conta Google para autenticar no TaMarcado!:
                </p>
                <GoogleLogin
                  onSuccess={handleGoogleLoginSuccess}
                  onError={() => setErro("Não foi possível concluir o login com o Google.")}
                />
                {carregando && (
                  <p className="text-xs text-slate-500">Validando conta com o servidor...</p>
                )}
              </div>
            )}

            <div className="mt-6 border-t border-slate-200 pt-4 text-center">
              <button
                type="button"
                onClick={irParaCadastro}
                className="text-sm font-semibold text-blue-600 hover:underline"
              >
                Se cadastrar
              </button>
            </div>
          </div>
        ) : (
          <div>
            <div className="mb-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => {
                  limparFeedback();
                  limparSelecaoGoogleCadastro();
                  setProvedor("LOCAL");
                }}
                className={`rounded-lg py-2 text-sm font-medium ${
                  provedor === "LOCAL" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
                }`}
              >
                Cadastro normal
              </button>
              <button
                type="button"
                onClick={() => {
                  limparFeedback();
                  setProvedor("GOOGLE");
                }}
                className={`rounded-lg py-2 text-sm font-medium ${
                  provedor === "GOOGLE" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
                }`}
              >
                Cadastro com Google
              </button>
            </div>

            {provedor === "GOOGLE" && (
              <div className="mb-4 flex flex-col items-center rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="mb-2 text-xs font-medium text-slate-600">
                  1. Vincule sua conta Google:
                </p>
                <GoogleLogin
                  onSuccess={handleGoogleCadastroSuccess}
                  onError={() => setErro("Falha ao conectar conta Google para cadastro.")}
                />
                {googleContaSelecionada && (
                  <p className="mt-2 text-xs font-medium text-emerald-700">
                    Conta selecionada: {googleContaSelecionada}
                  </p>
                )}
              </div>
            )}

            <form onSubmit={handleCadastro} className="space-y-3">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Nome completo</label>
                <input
                  type="text"
                  required
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Seu nome"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">E-mail</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="voce@exemplo.com"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              {provedor === "LOCAL" && (
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">Senha</label>
                  <input
                    type="password"
                    required
                    value={senha}
                    onChange={(e) => setSenha(e.target.value)}
                    placeholder="Crie uma senha"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={carregando}
                className="w-full rounded-lg bg-slate-900 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
              >
                {carregando
                  ? "Cadastrando..."
                  : provedor === "GOOGLE"
                  ? "Concluir cadastro com Google"
                  : "Concluir cadastro"}
              </button>
            </form>

            <div className="mt-5 text-center">
              <button
                type="button"
                onClick={voltarParaLogin}
                className="text-sm font-medium text-slate-600 hover:underline"
              >
                Já tenho conta — Voltar para o login
              </button>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}