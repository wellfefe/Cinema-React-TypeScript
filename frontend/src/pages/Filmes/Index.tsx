import { useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { z } from "zod";
import { api } from "../../services/api";
import type { Filme } from "../../models/Filme";
import { Input } from "../../components/Input";
import { Button } from "../../components/Button";

// verifica se a string yyyy-mm-dd representa uma data real

// schema com validação de campos + comparação de datas
// schema com validação de campos + comparação de datas
const filmeSchema = z
  .object({
    titulo: z.string().min(1, "Título é obrigatório."),
    sinopse: z.string().min(10, "Sinopse deve ter pelo menos 10 caracteres."),
    classificacao: z.string().min(1, "Classificação é obrigatória."),
    duracao: z
      .string()
      .refine((val) => Number(val) > 0, "Duração deve ser maior que 0."),
    genero: z.string().min(1, "Gênero é obrigatório."),
    dataInicio: z.string().min(1, "Data inicial é obrigatória."),
    dataFim: z.string().min(1, "Data final é obrigatória."),
  })
  .superRefine((data, ctx) => {
    const { dataInicio, dataFim } = data;

    // se estiverem vazias, o .min(1) já trata
    if (!dataInicio || !dataFim) return;

    const inicio = new Date(dataInicio);
    const fim = new Date(dataFim);

    // se por algum motivo vier uma data inválida
    if (isNaN(inicio.getTime())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["dataInicio"],
        message: "Data inicial inválida.",
      });
    }

    if (isNaN(fim.getTime())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["dataFim"],
        message: "Data final inválida.",
      });
    }

    // só compara se as duas datas forem válidas
    if (!isNaN(inicio.getTime()) && !isNaN(fim.getTime()) && fim < inicio) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["dataFim"],
        message: "Data final não pode ser menor que a data inicial.",
      });
    }
  });


type FilmeFormData = z.input<typeof filmeSchema>;
export const FilmesPage = () => {
  const [filmes, setFilmes] = useState<Filme[]>([]);
  const [form, setForm] = useState<FilmeFormData>({
    titulo: "",
    sinopse: "",
    classificacao: "",
    duracao: "",
    genero: "",
    dataInicio: "",
    dataFim: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  // 👇 agora o ID de edição é string
  const [editingId, setEditingId] = useState<string | null>(null);

  const resetForm = () => {
    setForm({
      titulo: "",
      sinopse: "",
      classificacao: "",
      duracao: "",
      genero: "",
      dataInicio: "",
      dataFim: "",
    });
    setErrors({});
    setEditingId(null);
  };

  const loadFilmes = async () => {
    const res = await api.get<Filme[]>("/filmes");
    setFilmes(res.data);
  };

  useEffect(() => {
    loadFilmes();
  }, []);

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    const result = filmeSchema.safeParse(form);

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

    const payload: Filme = {
      ...result.data,
      duracao: Number(result.data.duracao),
    };

    if (editingId) {
      await api.put(`/filmes/${editingId}`, payload);
    } else {
      await api.post("/filmes", payload);
    }

    resetForm();
    await loadFilmes();
  };

  // 👇 id agora é string
  const handleDelete = async (id?: string) => {
    if (!id) return;
    if (!confirm("Tem certeza que deseja excluir este filme?")) return;
    await api.delete(`/filmes/${id}`);
    await loadFilmes();
  };

  const handleEdit = (filme: Filme) => {
    if (!filme.id) return; // aqui o TS já sabe que é string
    setEditingId(filme.id);
    setForm({
      titulo: filme.titulo,
      sinopse: filme.sinopse,
      classificacao: filme.classificacao,
      duracao: String(filme.duracao),
      genero: filme.genero,
      dataInicio: filme.dataInicio,
      dataFim: filme.dataFim,
    });
    setErrors({});
  };

  return (
    <>
      <h1 className="mb-4">Módulo de Filmes</h1>
      <div className="row">
        {/* Formulário */}
        <div className="col-md-5">
          <h4>{editingId ? "Editar Filme" : "Novo Filme"}</h4>
          <form onSubmit={handleSubmit} className="row g-3">
            <div className="col-12">
              <Input
                id="titulo"
                name="titulo"
                value={form.titulo}
                onChange={handleChange}
                placeholder="Título do filme"
                error={errors.titulo}
              />
            </div>
            <div className="col-12">
              <label className="form-label" htmlFor="sinopse">
                Sinopse
              </label>
              <textarea
                id="sinopse"
                name="sinopse"
                className={`form-control ${
                  errors.sinopse ? "is-invalid" : ""
                }`}
                value={form.sinopse}
                onChange={handleChange}
              />
              {errors.sinopse && (
                <div className="invalid-feedback">{errors.sinopse}</div>
              )}
            </div>
            <div className="col-md-6">
              <Input
                id="classificacao"
                name="classificacao"
                value={form.classificacao}
                onChange={handleChange}
                placeholder="Ex: 12 anos"
                error={errors.classificacao}
              />
            </div>
            <div className="col-md-6">
              <Input
                id="duracao"
                name="duracao"
                type="number"
                value={form.duracao}
                onChange={handleChange}
                placeholder="Duração (minutos)"
                error={errors.duracao}
              />
            </div>
            <div className="col-md-6">
              <Input
                id="genero"
                name="genero"
                value={form.genero}
                onChange={handleChange}
                placeholder="Ação, Drama, etc."
                error={errors.genero}
              />
            </div>

            {/* Período de exibição */}
            <div className="col-md-6">
              <label className="form-label d-block">Período de exibição</label>

              <div className="row g-2">
                {/* Data de início */}
                <div className="col-6">
                  <label htmlFor="dataInicio" className="form-label">
                    DataInicio
                  </label>
                  <input
                    id="dataInicio"
                    name="dataInicio"
                    type="date"
                    className={`form-control ${
                      errors.dataInicio ? "is-invalid" : ""
                    }`}
                    value={form.dataInicio}
                    onChange={handleChange}
                    style={{ position: "relative" }}
                  />
                  {errors.dataInicio && (
                    <div className="invalid-feedback">{errors.dataInicio}</div>
                  )}
                </div>

                {/* Data de fim */}
                <div className="col-6">
                  <label htmlFor="dataFim" className="form-label">
                    DataFim
                  </label>
                  <input
                    id="dataFim"
                    name="dataFim"
                    type="date"
                    className={`form-control ${
                      errors.dataFim ? "is-invalid" : ""
                    }`}
                    value={form.dataFim}
                    onChange={handleChange}
                    min={form.dataInicio || undefined}
                    style={{ position: "relative" }}
                  />
                  {errors.dataFim && (
                    <div className="invalid-feedback">{errors.dataFim}</div>
                  )}
                </div>
              </div>
            </div>

            <div className="col-12 d-flex gap-2">
              <Button
                type="submit"
                label={editingId ? "Salvar alterações" : "Cadastrar Filme"}
                variant="primary"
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
          <h4 className="mb-3">Filmes cadastrados</h4>
          <table className="table table-striped">
            <thead>
              <tr>
                <th>Título</th>
                <th>Classificação</th>
                <th>Duração</th>
                <th>Gênero</th>
                <th>Período</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {filmes.map((filme) => (
                <tr key={filme.id}>
                  <td>{filme.titulo}</td>
                  <td>{filme.classificacao}</td>
                  <td>{filme.duracao} min</td>
                  <td>{filme.genero}</td>
                  <td>
                    {filme.dataInicio} até {filme.dataFim}
                  </td>
                  <td className="d-flex gap-2">
                    <button
                      className="btn btn-sm btn-outline-primary"
                      onClick={() => handleEdit(filme)}
                      title="Editar filme"
                    >
                      <i className="bi bi-pencil"></i>
                    </button>
                    <button
                      className="btn btn-sm btn-danger"
                      onClick={() => handleDelete(filme.id)}
                      title="Excluir filme"
                    >
                      <i className="bi bi-trash"></i>
                    </button>
                  </td>
                </tr>
              ))}
              {filmes.length === 0 && (
                <tr>
                  <td colSpan={6}>Nenhum filme cadastrado.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};