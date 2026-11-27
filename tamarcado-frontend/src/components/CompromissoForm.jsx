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

const OPCOES_LEMBRETE = [
  { valor: 0, texto: "Sem lembrete" },
  { valor: 5, texto: "5 minutos antes" },
  { valor: 10, texto: "10 minutos antes" },
  { valor: 15, texto: "15 minutos antes" },
  { valor: 30, texto: "30 minutos antes" },
  { valor: 60, texto: "1 hora antes" },
];

function obterErroAntecedencia(dataHoraInicio, minutos) {
  if (!dataHoraInicio || minutos <= 0) return "";

  const inicioTimestamp = new Date(dataHoraInicio).getTime();
  if (
    Number.isFinite(inicioTimestamp) &&
    inicioTimestamp <= Date.now() + minutos * 60_000
  ) {
    return "Esse horário não permite a antecedência selecionada. Escolha um lembrete menor ou um início mais distante.";
  }
  return "";
}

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
    const formAtualizado = { ...form, [name]: value };
    setForm(formAtualizado);
    setErroLocal(
      obterErroAntecedencia(
        formAtualizado.dataHoraInicio,
        Number(formAtualizado.lembreteAntecedenciaMinutos)
      )
    );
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
    const erroAntecedencia = obterErroAntecedencia(
      form.dataHoraInicio,
      Number(form.lembreteAntecedenciaMinutos)
    );
    if (erroAntecedencia) {
      setErroLocal(erroAntecedencia);
      return;
    }
    if (form.dataHoraFim <= form.dataHoraInicio) {
      setErroLocal("A data/hora de fim deve ser posterior ao início.");
      return;
    }

    const payload = {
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
    <section className="panel commitment-form-panel">
      <div className="panel-heading">
        <div className="panel-title">
          <span className="panel-icon" aria-hidden="true">＋</span>
          <h2>{compromissoEmEdicao ? "Editar compromisso" : "Novo compromisso"}</h2>
        </div>
        {compromissoEmEdicao && (
          <button
            type="button"
            onClick={onCancelarEdicao}
            className="text-button"
          >
            Cancelar edição
          </button>
        )}
      </div>

      {erroLocal && (
        <div role="alert" className="form-message form-message--error">
          {erroLocal}
        </div>
      )}

      {feriadosDaData.length > 0 && (
        <div className="holiday-alert">
          <strong>Atenção — Feriado nacional nessa data:</strong>{" "}
          {feriadosDaData.join(", ")}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="commitment-form">
        <div className="form-field">
          <label htmlFor="compromisso-titulo">
            Título do compromisso
          </label>
          <input
            id="compromisso-titulo"
            type="text"
            name="titulo"
            required
            value={form.titulo}
            onChange={handleChange}
            placeholder="Ex.: Reunião de alinhamento / Consulta"
          />
        </div>

        <div className="form-field">
          <label htmlFor="compromisso-descricao">
            Descrição (opcional)
          </label>
          <textarea
            id="compromisso-descricao"
            name="descricao"
            value={form.descricao}
            onChange={handleChange}
            rows={3}
            maxLength={2000}
            placeholder="Detalhes sobre o compromisso"
          />
        </div>

        <div className="form-field">
          <label htmlFor="compromisso-categoria">
            Categoria
          </label>
          <select
            id="compromisso-categoria"
            name="categoriaId"
            required
            value={form.categoriaId}
            onChange={handleChange}
            disabled={carregandoCategorias || categorias.length === 0}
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

        <div className="form-field-row">
          <div className="form-field">
            <label htmlFor="compromisso-inicio">
              Início
            </label>
            <input
              id="compromisso-inicio"
              type="datetime-local"
              name="dataHoraInicio"
              required
              min={minimoDataHora}
              value={form.dataHoraInicio}
              onChange={handleChange}
            />
          </div>

          <div className="form-field">
            <label htmlFor="compromisso-fim">
              Fim
            </label>
            <input
              id="compromisso-fim"
              type="datetime-local"
              name="dataHoraFim"
              required
              min={form.dataHoraInicio || minimoDataHora}
              value={form.dataHoraFim}
              onChange={handleChange}
            />
          </div>
        </div>

        <div className="form-field">
          <label htmlFor="lembreteAntecedenciaMinutos">
            Avisar antes do compromisso
          </label>
          <select
            id="lembreteAntecedenciaMinutos"
            name="lembreteAntecedenciaMinutos"
            value={form.lembreteAntecedenciaMinutos}
            onChange={handleChange}
          >
            {OPCOES_LEMBRETE.map((opcao) => (
              <option
                key={opcao.valor}
                value={opcao.valor}
              >
                {opcao.texto}
              </option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          disabled={salvando}
          className="button button--primary commitment-submit"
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