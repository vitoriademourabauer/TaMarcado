const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8080/api";

async function parseResponse(response) {
  const contentType = response.headers.get("content-type") || "";
  const isJson =
    contentType.includes("application/json") || contentType.includes("+json");
  const data = isJson ? await response.json() : await response.text();

  if (!response.ok) {
    const message =
      typeof data === "object" && data !== null
        ? data.message || data.detail || data.title
        : typeof data === "string" && data.trim()
          ? data
          : null;
    const error = new Error(message || `Erro HTTP ${response.status}`);
    error.status = response.status;
    throw error;
  }

  return data;
}

async function apiFetch(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    cache: "no-store",
    credentials: "include",
  });
  return parseResponse(response);
}

export async function cadastrarUsuario(payload) {
  return apiFetch(`${API_BASE}/usuarios/cadastro`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function cadastrarUsuarioGoogle(payload) {
  return apiFetch(`${API_BASE}/usuarios/cadastro/google`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function loginUsuario(payload) {
  return apiFetch(`${API_BASE}/usuarios/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function obterSessao() {
  return apiFetch(`${API_BASE}/usuarios/sessao`);
}

export async function logoutUsuario() {
  return apiFetch(`${API_BASE}/usuarios/logout`, {
    method: "POST",
  });
}

export async function listarCompromissos() {
  return apiFetch(`${API_BASE}/compromissos`);
}

export async function listarNotificacoes() {
  return apiFetch(`${API_BASE}/notificacoes`);
}

export async function marcarNotificacaoComoLida(id) {
  return apiFetch(`${API_BASE}/notificacoes/${id}/lida`, {
    method: "PATCH",
  });
}

export async function removerNotificacao(id) {
  return apiFetch(`${API_BASE}/notificacoes/${id}`, {
    method: "DELETE",
  });
}

export async function listarCategorias() {
  return apiFetch(`${API_BASE}/categorias`);
}

export async function criarCompromisso(payload) {
  return apiFetch(`${API_BASE}/compromissos`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function atualizarCompromisso(id, payload) {
  return apiFetch(`${API_BASE}/compromissos/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function cancelarCompromisso(id) {
  return apiFetch(`${API_BASE}/compromissos/${id}/cancelar`, {
    method: "POST",
  });
}

export async function concluirCompromisso(id) {
  return apiFetch(`${API_BASE}/compromissos/${id}/concluir`, {
    method: "POST",
  });
}

export async function excluirCompromisso(id) {
  return apiFetch(`${API_BASE}/compromissos/${id}`, {
    method: "DELETE",
  });
}

export async function consultarFeriados(dataIso) {
  const params = new URLSearchParams({ data: dataIso });
  return apiFetch(`${API_BASE}/compromissos/feriados?${params.toString()}`);
}
