import { useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { z } from "zod";
import { api } from "../../services/api";
import type { Sessao } from "../../models/Sessao";
import type { Filme } from "../../models/Filme";
import type { Sala } from "../../models/Sala";
import { Button } from "../../components/Button";
import { Link } from "react-router-dom";

const sessaoSchema = z.object({
  filmeId: z.string().min(1, "Selecione um filme."),
  salaId: z.string().min(1, "Selecione uma sala."),
  dataHora: z.string().min(1, "Data e hora são obrigatórias."),
});

type SessaoFormData = z.input<typeof sessaoSchema>;

export const SessoesPage = () => {
  const [sessoes, setSessoes] = useState<Sessao[]>([]);
  const [filmes, setFilmes] = useState<Filme[]>([]);
  const [salas, setSalas] = useState<Sala[]>([]);
  const [form, setForm] = useState<SessaoFormData>({
    filmeId: "",
    salaId: "",
    dataHora: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [editingId, setEditingId] = useState<string | null>(null);

  const resetForm = () => {
    setForm({
      filmeId: "",
      salaId: "",
      dataHora: "",
    });
    setErrors({});
    setEditingId(null);
  };

  const loadData = async () => {
    const [sessRes, filmesRes, salasRes] = await Promise.all([
      api.get<Sessao[]>("/sessoes"),
      api.get<Filme[]>("/filmes"),
      api.get<Sala[]>("/salas"),
    ]);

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

    const result = sessaoSchema.safeParse(form);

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

    const payload: Sessao = {
      filmeId: result.data.filmeId,
      salaId: result.data.salaId,
      dataHora: result.data.dataHora,
    };

    if (editingId) {
      await api.put(`/sessoes/${editingId}`, payload);
    } else {
      await api.post("/sessoes", payload);
    }

    resetForm();
    await loadData();
  };

  const handleDelete = async (id?: string) => {
    if (!id) return;
    if (!confirm("Deseja excluir esta sessão?")) return;
    await api.delete(`/sessoes/${id}`);
    await loadData();
  };

  const handleEdit = (sessao: Sessao) => {
    if (!sessao.id) return;
    setEditingId(sessao.id);
    setForm({
      filmeId: sessao.filmeId,
      salaId: sessao.salaId,
      dataHora: sessao.dataHora,
    });
    setErrors({});
  };

  return (
    <>
      <h1 className="mb-4">Módulo de Sessões</h1>

      <div className="row">
        {/* Formulário */}
        <div className="col-md-4">
          <h4>{editingId ? "Editar Sessão" : "Agendar Sessão"}</h4>
          <form onSubmit={handleSubmit} className="row g-3">
            <div className="col-12">
              <label className="form-label" htmlFor="filmeId">
                Filme
              </label>
              <select
                id="filmeId"
                name="filmeId"
                className={`form-select ${errors.filmeId ? "is-invalid" : ""}`}
                value={form.filmeId}
                onChange={handleChange}
              >
                <option value="">Selecione um filme</option>
                {filmes.map((filme) => (
                  <option key={filme.id} value={filme.id}>
                    {filme.titulo}
                  </option>
                ))}
              </select>
              {errors.filmeId && (
                <div className="invalid-feedback">{errors.filmeId}</div>
              )}
            </div>

            <div className="col-12">
              <label className="form-label" htmlFor="salaId">
                Sala
              </label>
              <select
                id="salaId"
                name="salaId"
                className={`form-select ${errors.salaId ? "is-invalid" : ""}`}
                value={form.salaId}
                onChange={handleChange}
              >
                <option value="">Selecione uma sala</option>
                {salas.map((sala) => (
                  <option key={sala.id} value={sala.id}>
                    Sala {sala.numero}
                  </option>
                ))}
              </select>
              {errors.salaId && (
                <div className="invalid-feedback">{errors.salaId}</div>
              )}
            </div>

            <div className="col-12">
              <label className="form-label" htmlFor="dataHora">
                DataHora
              </label>
              <input
                id="dataHora"
                name="dataHora"
                type="datetime-local"
                className={`form-control ${
                  errors.dataHora ? "is-invalid" : ""
                }`}
                value={form.dataHora}
                onChange={handleChange}
              />
              {errors.dataHora && (
                <div className="invalid-feedback">{errors.dataHora}</div>
              )}
            </div>

            <div className="col-12">
              <Button
                type="submit"
                label={editingId ? "Salvar alterações" : "Agendar Sessão"}
              />
            </div>
          </form>
        </div>

        {/* Listagem */}
        <div className="col-md-8">
          <h4 className="mb-3">Sessões agendadas</h4>
          <table className="table table-striped">
            <thead>
              <tr>
                <th>Filme</th>
                <th>Sala</th>
                <th>Data/Hora</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {sessoes.map((sessao) => {
                const filme = filmes.find((f) => f.id === sessao.filmeId);
                const sala = salas.find((s) => s.id === sessao.salaId);

                return (
                  <tr key={sessao.id}>
                    <td>{filme ? filme.titulo : "—"}</td>
                    <td>{sala ? `Sala ${sala.numero}` : "Sala —"}</td>
                    <td>{new Date(sessao.dataHora).toLocaleString()}</td>
                    <td className="d-flex gap-2">
                      <button
                        className="btn btn-sm btn-outline-primary"
                        onClick={() => handleEdit(sessao)}
                        title="Editar sessão"
                      >
                        <i className="bi bi-pencil"></i>
                      </button>
                      <button
                        className="btn btn-sm btn-danger"
                        onClick={() => handleDelete(sessao.id)}
                        title="Excluir sessão"
                      >
                        <i className="bi bi-trash"></i>
                      </button>
                      <Link
                        to={`/venda-ingresso/${sessao.id}`}
                        className="btn btn-sm btn-success"
                        title="Vender ingresso"
                      >
                        <i className="bi bi-ticket-perforated"></i>
                      </Link>
                    </td>
                  </tr>
                );
              })}
              {sessoes.length === 0 && (
                <tr>
                  <td colSpan={4}>Nenhuma sessão cadastrada.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};