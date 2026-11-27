import { useEffect, useState } from "react";
import { consultarFeriados } from "../services/api";

const FORM_VAZIO = {
  titulo: "",
  categoriaId: "",
  descricao: "",
  dataHoraInicio: "",
  dataHoraFim: "",
  lembreteAntecedenciaMinutos: 15,
};

function toDateTimeLocal(isoString) {
  if (!isoString) return "";
  return String(isoString).slice(0, 16);
}

function obterMinimoDataHora() {
  const data = new Date();
  data.setSeconds(0, 0);
  data.setMinutes(data.getMinutes() + 1);
  data.setMinutes(data.getMinutes() - data.getTimezoneOffset());

  return data.toISOString().slice(0, 16);
}

export default function CompromissoForm({
  usuarioLogado,
  compromissoEmEdicao,
  onSalvar,
  onCancelarEdicao,
  salvando,
  categorias,
  carregandoCategorias,
}) {
  const [form, setForm] = useState(FORM_VAZIO);
  const [feriadosDaData, setFeriadosDaData] = useState([]);
  const [erroLocal, setErroLocal] = useState("");
  const minimoDataHora = obterMinimoDataHora();

  useEffect(() => {
    if (compromissoEmEdicao) {
      setForm({
        titulo: compromissoEmEdicao.titulo || "",
        categoriaId: String(compromissoEmEdicao.categoriaId ?? ""),
        descricao: compromissoEmEdicao.descricao || "",
        dataHoraInicio: toDateTimeLocal(compromissoEmEdicao.dataHoraInicio),
        dataHoraFim: toDateTimeLocal(compromissoEmEdicao.dataHoraFim),
        lembreteAntecedenciaMinutos: String(compromissoEmEdicao.lembreteAntecedenciaMinutos ?? 0),
      });
    } else {
      setForm(FORM_VAZIO);
    }
    setErroLocal("");
  }, [compromissoEmEdicao]);

  useEffect(() => {
    const dataIso = form.dataHoraInicio ? form.dataHoraInicio.slice(0, 10) : "";
    if (!dataIso || dataIso.length !== 10) {
      setFeriadosDaData([]);
      return;
    }

    let ativo = true;
    consultarFeriados(dataIso)
      .then((lista) => {
        if (ativo) {
          setFeriadosDaData(Array.isArray(lista) ? lista : []);
        }
      })
      .catch(() => {
        if (ativo) {
          setFeriadosDaData([]);
        }
      });

    return () => {
      ativo = false;
    };
  }, [form.dataHoraInicio]);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErroLocal("");
  }

  async function handleSubmit(e) {
    e.preventDefault();

    if (!form.titulo.trim()) {
      setErroLocal("Informe o título do compromisso.");
      return;
    }
    
    if (!form.categoriaId) {
      setErroLocal("Selecione uma categoria.");
      return;
    }

    if (!form.dataHoraInicio || !form.dataHoraFim) {
      setErroLocal("Informe data e hora de início e de fim.");
      return;
    }
    if (form.dataHoraInicio < obterMinimoDataHora()) {
      setErroLocal("A data e o horário de início devem ser posteriores ao momento atual.");
      return;
    }
    if (form.dataHoraFim <= form.dataHoraInicio) {
      setErroLocal("A data/hora de fim deve ser posterior ao início.");
      return;
    }

    const payload = {
      usuarioId: usuarioLogado?.id ?? 1,
      categoriaId: Number(form.categoriaId),
      descricao: form.descricao.trim(),
      titulo: form.titulo.trim(),
      dataHoraInicio: form.dataHoraInicio,
      dataHoraFim: form.dataHoraFim,
      lembreteAntecedenciaMinutos: Number(form.lembreteAntecedenciaMinutos),
      status: compromissoEmEdicao?.status || "AGENDADO",
    };

    const ok = await onSalvar(payload, compromissoEmEdicao?.id);
    if (ok && !compromissoEmEdicao) {
      setForm(FORM_VAZIO);
      setFeriadosDaData([]);
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-slate-900">
          {compromissoEmEdicao ? "Editar compromisso" : "Novo compromisso"}
        </h2>
        {compromissoEmEdicao && (
          <button
            type="button"
            onClick={onCancelarEdicao}
            className="text-sm font-medium text-slate-600 hover:underline"
          >
            Cancelar edição
          </button>
        )}
      </div>

      {erroLocal && (
        <div role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {erroLocal}
        </div>
      )}

      {feriadosDaData.length > 0 && (
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <strong>Atenção — Feriado nacional nessa data:</strong>{" "}
          {feriadosDaData.join(", ")}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">
            Título do compromisso
          </label>
          <input
            type="text"
            name="titulo"
            required
            value={form.titulo}
            onChange={handleChange}
            placeholder="Ex.: Reunião de alinhamento / Consulta"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">
            Descrição (opcional)
          </label>
          <textarea
            name="descricao"
            value={form.descricao}
            onChange={handleChange}
            rows={3}
            maxLength={2000}
            placeholder="Detalhes sobre o compromisso"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">
            Categoria
          </label>
          <select
            name="categoriaId"
            required
            value={form.categoriaId}
            onChange={handleChange}
            disabled={carregandoCategorias || categorias.length === 0}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="">
              {carregandoCategorias
                ? "Carregando categorias..."
                : "Selecione uma categoria"}
            </option>
            {categorias.map((categoria) => (
              <option key={categoria.id} value={categoria.id}>
                {categoria.nome}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Início
            </label>
            <input
              type="datetime-local"
              name="dataHoraInicio"
              required
              min={minimoDataHora}
              value={form.dataHoraInicio}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Fim
            </label>
            <input
              type="datetime-local"
              name="dataHoraFim"
              required
              min={form.dataHoraInicio || minimoDataHora}
              value={form.dataHoraFim}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label htmlFor="lembreteAntecedenciaMinutos" className="mb-1 block text-sm font-medium text-slate-700">
            Avisar antes do compromisso
          </label>
          <select
            id="lembreteAntecedenciaMinutos"
            name="lembreteAntecedenciaMinutos"
            value={form.lembreteAntecedenciaMinutos}
            onChange={handleChange}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
          >
            <option value="0">Sem lembrete</option>
            <option value="5">5 minutos antes</option>
            <option value="10">10 minutos antes</option>
            <option value="15">15 minutos antes</option>
            <option value="30">30 minutos antes</option>
            <option value="60">1 hora antes</option>
          </select>
        </div>

        <button
          type="submit"
          disabled={salvando}
          className="w-full rounded-lg bg-slate-900 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
        >
          {salvando
            ? "Salvando..."
            : compromissoEmEdicao
            ? "Salvar alterações"
            : "Criar compromisso"}
        </button>
      </form>
    </section>
  );
}