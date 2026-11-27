import { useState } from "react";
import { GoogleLogin } from "@react-oauth/google";
import BrandMark from "./BrandMark";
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

  const cadastroAtivo = modoTela === "register";

  return (
    <main className="auth-page">
      <div className="auth-layout">
        <section className="auth-intro">
          <a className="brand-lockup" href="/" aria-label="TáMarcado início">
            <BrandMark />
            <span>Tá<span className="brand-accent">Marcado</span>!</span>
          </a>
          <div className="auth-intro-copy">
            <span className="eyebrow">SEU TEMPO, BEM ORGANIZADO</span>
            <h1>Seus compromissos, <span>no lugar certo.</span></h1>
            <p>Organize sua rotina, acompanhe sua agenda e receba lembretes no momento certo.</p>
          </div>
          <div className="auth-feature">
            <span className="auth-feature-icon" aria-hidden="true">✓</span>
            <div>
              <strong>Uma rotina mais leve</strong>
              <p>Tenha seus próximos compromissos sempre à vista.</p>
            </div>
          </div>
          <div className="auth-glow" aria-hidden="true" />
        </section>

        <section className="auth-card">
          <div className="auth-card-heading">
            <span className="auth-card-kicker">{cadastroAtivo ? "COMECE AGORA" : "BEM-VINDA(O) DE VOLTA"}</span>
            <h2>{cadastroAtivo ? "Criar sua conta" : "Acesse sua conta"}</h2>
            <p>
              {cadastroAtivo
                ? "Preencha seus dados para organizar seus compromissos."
                : "Entre para continuar organizando sua agenda."}
            </p>
          </div>

          {erro && <div role="alert" className="form-message form-message--error">{erro}</div>}
          {mensagem && <div role="status" className="form-message form-message--success">{mensagem}</div>}

          <div className="auth-tabs" role="group" aria-label="Método de acesso">
            <button
              type="button"
              aria-pressed={provedor === "LOCAL"}
              className={provedor === "LOCAL" ? "auth-tab auth-tab--active" : "auth-tab"}
              onClick={() => {
                limparFeedback();
                if (cadastroAtivo) limparSelecaoGoogleCadastro();
                setProvedor("LOCAL");
              }}
            >
              E-mail e senha
            </button>
            <button
              type="button"
              aria-pressed={provedor === "GOOGLE"}
              className={provedor === "GOOGLE" ? "auth-tab auth-tab--active" : "auth-tab"}
              onClick={() => {
                limparFeedback();
                setProvedor("GOOGLE");
              }}
            >
              Google
            </button>
          </div>

          {!cadastroAtivo && provedor === "LOCAL" && (
            <form onSubmit={handleLoginLocal} className="auth-form">
              <div className="form-field">
                <label htmlFor="login-email">E-mail</label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="voce@exemplo.com"
                />
              </div>
              <div className="form-field">
                <label htmlFor="login-password">Senha</label>
                <input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={loginSenha}
                  onChange={(e) => setLoginSenha(e.target.value)}
                  placeholder="Sua senha"
                />
              </div>
              <button type="submit" disabled={carregando} className="button button--primary auth-submit">
                {carregando ? "Entrando..." : "Entrar na minha conta"}
              </button>
            </form>
          )}

          {cadastroAtivo && provedor === "LOCAL" && (
            <form onSubmit={handleCadastro} className="auth-form">
              <div className="form-field">
                <label htmlFor="register-name">Nome completo</label>
                <input
                  id="register-name"
                  type="text"
                  autoComplete="name"
                  required
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Como podemos te chamar?"
                />
              </div>
              <div className="form-field">
                <label htmlFor="register-email">E-mail</label>
                <input
                  id="register-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="voce@exemplo.com"
                />
              </div>
              <div className="form-field">
                <label htmlFor="register-password">Senha</label>
                <input
                  id="register-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  placeholder="Crie uma senha"
                />
              </div>
              <button type="submit" disabled={carregando} className="button button--primary auth-submit">
                {carregando ? "Criando conta..." : "Criar minha conta"}
              </button>
            </form>
          )}

          {provedor === "GOOGLE" && (
            <div className="google-panel">
              {cadastroAtivo && (
                <>
                  <p>Conecte sua conta Google para preencher seus dados.</p>
                  {googleContaSelecionada && (
                    <span className="google-account">Conta selecionada: {googleContaSelecionada}</span>
                  )}
                  <GoogleLogin
                    onSuccess={handleGoogleCadastroSuccess}
                    onError={() => setErro("Falha ao conectar conta Google para cadastro.")}
                  />
                  <button
                    type="button"
                    disabled={carregando || !googleIdTokenCadastro}
                    className="button button--primary auth-submit"
                    onClick={handleCadastro}
                  >
                    {carregando ? "Criando conta..." : "Concluir cadastro com Google"}
                  </button>
                </>
              )}
              {!cadastroAtivo && (
                <>
                  <p>Entre com a conta Google cadastrada no TáMarcado.</p>
                  <GoogleLogin
                    onSuccess={handleGoogleLoginSuccess}
                    onError={() => setErro("Não foi possível concluir o login com o Google.")}
                  />
                  {carregando && <span className="auth-loading">Validando sua conta...</span>}
                </>
              )}
            </div>
          )}

          <div className="auth-switch">
            <span>{cadastroAtivo ? "Já tem uma conta?" : "Ainda não tem uma conta?"}</span>
            <button type="button" onClick={cadastroAtivo ? voltarParaLogin : irParaCadastro}>
              {cadastroAtivo ? "Fazer login" : "Criar conta"}
            </button>
          </div>
          <p className="auth-security">Seus dados são usados somente para proteger e organizar sua agenda.</p>
        </section>
      </div>
    </main>
  );
}