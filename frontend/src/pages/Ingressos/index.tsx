import { useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { z } from "zod";
import { api } from "../../services/api";
import type { Ingresso, TipoIngresso } from "../../models/Ingresso";
import type { Sessao } from "../../models/Sessao";
import type { Filme } from "../../models/Filme";
import type { Sala } from "../../models/Sala";
import { Input } from "../../components/Input";
import { Button } from "../../components/Button";

const ingressoSchema = z.object({
  sessaoId: z.string().min(1, "Selecione uma sessão."),
  valorBase: z
    .string()
    .refine((v) => Number(v) > 0, "O valor deve ser maior que 0."),
  tipo: z.union([z.literal("INTEIRA"), z.literal("MEIA")]),
});

type IngressoFormData = z.input<typeof ingressoSchema>;

export const IngressosPage = () => {
  const [ingressos, setIngressos] = useState<Ingresso[]>([]);
  const [sessoes, setSessoes] = useState<Sessao[]>([]);
  const [filmes, setFilmes] = useState<Filme[]>([]);
  const [salas, setSalas] = useState<Sala[]>([]);
  const [form, setForm] = useState<IngressoFormData>({
    sessaoId: "",
    valorBase: "",
    tipo: "INTEIRA",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [editingId, setEditingId] = useState<string | null>(null);

  const resetForm = () => {
    setForm({
      sessaoId: "",
      valorBase: "",
      tipo: "INTEIRA",
    });
    setErrors({});
    setEditingId(null);
  };

  const loadData = async () => {
    const [ingRes, sessRes, filmesRes, salasRes] = await Promise.all([
      api.get<Ingresso[]>("/ingressos"),
      api.get<Sessao[]>("/sessoes"),
      api.get<Filme[]>("/filmes"),
      api.get<Sala[]>("/salas"),
    ]);

    setIngressos(ingRes.data);
    setSessoes(sessRes.data);
    setFilmes(filmesRes.data);
    setSalas(salasRes.data);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    const result = ingressoSchema.safeParse(form);

    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.issues.forEach((issue) => {
        const field = issue.path[0] as string;
        fieldErrors[field] = issue.message;
      });
      setErrors(fieldErrors);
      return;
    }

    setErrors({});

    const valorBase = Number(result.data.valorBase);
    const tipo = result.data.tipo as TipoIngresso;
    const valorFinal = tipo === "MEIA" ? valorBase / 2 : valorBase;

    const payload: Ingresso = {
      sessaoId: result.data.sessaoId,
      tipo,
      valor: valorFinal,
    };

    if (editingId) {
      await api.put(`/ingressos/${editingId}`, payload);
    } else {
      await api.post("/ingressos", payload);
    }

    resetForm();
    await loadData();
  };

  const handleDelete = async (id?: string) => {
    if (!id) return;
    if (!confirm("Deseja excluir este ingresso?")) return;
    await api.delete(`/ingressos/${id}`);
    await loadData();
  };

  const handleEdit = (ingresso: Ingresso) => {
    if (!ingresso.id) return;
    setEditingId(ingresso.id);

    const base =
      ingresso.tipo === "MEIA" ? ingresso.valor * 2 : ingresso.valor;

    setForm({
      sessaoId: ingresso.sessaoId,
      valorBase: base.toString(),
      tipo: ingresso.tipo,
    });
    setErrors({});
  };

  const getSessao = (id: string) => sessoes.find((s) => s.id === id);

  const getFilmeTituloBySessao = (sessaoId: string) => {
    const sessao = getSessao(sessaoId);
    const filme = filmes.find((f) => f.id === sessao?.filmeId);
    return filme?.titulo ?? "—";
  };

  const getSalaNumeroBySessao = (sessaoId: string) => {
    const sessao = getSessao(sessaoId);
    const sala = salas.find((s) => s.id === sessao?.salaId);
    return sala?.numero ?? "—";
  };

  const getDataHoraBySessao = (sessaoId: string) => {
    const sessao = getSessao(sessaoId);
    if (!sessao) return "—";
    return new Date(sessao.dataHora).toLocaleString();
  };

  return (
    <>
      <h1 className="mb-4">Módulo de Ingressos</h1>

      <div className="row">
        {/* Formulário */}
        <div className="col-md-5">
          <h4>{editingId ? "Editar Ingresso" : "Novo Ingresso"}</h4>
          <form onSubmit={handleSubmit} className="row g-3">
            <div className="col-12">
              <label className="form-label" htmlFor="sessaoId">
                Sessão
              </label>
              <select
                id="sessaoId"
                name="sessaoId"
                className={`form-select ${
                  errors.sessaoId ? "is-invalid" : ""
                }`}
                value={form.sessaoId}
                onChange={handleChange}
              >
                <option value="">Selecione uma sessão</option>
                {sessoes.map((sessao) => {
                  const filmeTitulo = getFilmeTituloBySessao(sessao.id!);
                  const salaNumero = getSalaNumeroBySessao(sessao.id!);
                  const dataHora = getDataHoraBySessao(sessao.id!);
                  return (
                    <option key={sessao.id} value={sessao.id}>
                      {filmeTitulo} — Sala {salaNumero} — {dataHora}
                    </option>
                  );
                })}
              </select>
              {errors.sessaoId && (
                <div className="invalid-feedback">{errors.sessaoId}</div>
              )}
            </div>

            <div className="col-md-6">
              <Input
                id="valorBase"
                name="valorBase"
                type="number"
                placeholder="Valor base (R$)"
                value={form.valorBase}
                onChange={handleChange}
                error={errors.valorBase}
              />
            </div>

            <div className="col-md-6">
              <label className="form-label" htmlFor="tipo">
                Tipo
              </label>
              <select
                id="tipo"
                name="tipo"
                className={`form-select ${errors.tipo ? "is-invalid" : ""}`}
                value={form.tipo}
                onChange={handleChange}
              >
                <option value="INTEIRA">Inteira</option>
                <option value="MEIA">Meia</option>
              </select>
              {errors.tipo && (
                <div className="invalid-feedback">{errors.tipo}</div>
              )}
            </div>

            <div className="col-12 d-flex gap-2">
              <Button
                type="submit"
                label={editingId ? "Salvar alterações" : "Cadastrar Ingresso"}
              />
              {editingId && (
                <Button
                  type="button"
                  label="Cancelar edição"
                  variant="secondary"
                  onClick={resetForm}
                />
              )}
            </div>
          </form>
        </div>

        {/* Listagem */}
        <div className="col-md-7">
          <h4 className="mb-3">Ingressos cadastrados</h4>
          <table className="table table-striped">
            <thead>
              <tr>
                <th>Filme</th>
                <th>Sala</th>
                <th>Data/Hora</th>
                <th>Tipo</th>
                <th>Valor (R$)</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {ingressos.map((ingresso) => (
                <tr key={ingresso.id}>
                  <td>{getFilmeTituloBySessao(ingresso.sessaoId)}</td>
                  <td>Sala {getSalaNumeroBySessao(ingresso.sessaoId)}</td>
                  <td>{getDataHoraBySessao(ingresso.sessaoId)}</td>
                  <td>{ingresso.tipo}</td>
                  <td>{ingresso.valor.toFixed(2)}</td>
                  <td className="d-flex gap-2">
                    <button
                      className="btn btn-sm btn-outline-primary"
                      onClick={() => handleEdit(ingresso)}
                      title="Editar ingresso"
                    >
                      <i className="bi bi-pencil"></i>
                    </button>
                    <button
                      className="btn btn-sm btn-danger"
                      onClick={() => handleDelete(ingresso.id)}
                      title="Excluir ingresso"
                    >
                      <i className="bi bi-trash"></i>
                    </button>
                  </td>
                </tr>
              ))}
              {ingressos.length === 0 && (
                <tr>
                  <td colSpan={6}>Nenhum ingresso cadastrado.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};