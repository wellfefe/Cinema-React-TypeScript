import { useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { z } from "zod";
import { api } from "../../services/api";
import type { LancheCombo } from "../../models/LancheCombo";
import { Input } from "../../components/Input";
import { Button } from "../../components/Button";

const lancheSchema = z.object({
  nome: z.string().min(1, "Nome é obrigatório."),
  descricao: z.string().min(1, "Descrição é obrigatória."),
  valorUnitario: z
    .string()
    .refine((v) => Number(v) > 0, "Valor deve ser maior que 0."),
  qtdInicial: z
    .string()
    .refine((v) => Number(v) >= 0, "Quantidade inicial deve ser maior ou igual a 0."),
});

type LancheFormData = z.input<typeof lancheSchema>;

export const LanchesPage = () => {
  const [lanches, setLanches] = useState<LancheCombo[]>([]);
  const [form, setForm] = useState<LancheFormData>({
    nome: "",
    descricao: "",
    valorUnitario: "",
    qtdInicial: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [editingId, setEditingId] = useState<string | null>(null);


  const resetForm = () => {
    setForm({
      nome: "",
      descricao: "",
      valorUnitario: "",
      qtdInicial: "",
    });
    setErrors({});
    setEditingId(null);
  };

  const loadLanches = async () => {
    const res = await api.get<LancheCombo[]>("/lanches");
    setLanches(res.data);
  };

  useEffect(() => {
    loadLanches();
  }, []);

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    const result = lancheSchema.safeParse(form);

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

    const payload: LancheCombo = {
      nome: result.data.nome,
      descricao: result.data.descricao,
      valorUnitario: Number(result.data.valorUnitario),
      qtdInicial: Number(result.data.qtdInicial),
    };

    if (editingId) {
      await api.put(`/lanches/${editingId}`, payload);
    } else {
      await api.post("/lanches", payload);
    }

    resetForm();
    await loadLanches();
  };

  const handleEdit = (lanche: LancheCombo) => {
    if (!lanche.id) return;
    setEditingId(lanche.id);
    setForm({
      nome: lanche.nome,
      descricao: lanche.descricao,
      valorUnitario: String(lanche.valorUnitario),
      qtdInicial: String(lanche.qtdInicial),
    });
    setErrors({});
  };

  const handleDelete = async (id?: string) => {
  if (!id) return;
  if (!confirm("Tem certeza que deseja excluir este lanche?")) return;
  await api.delete(`/lanches/${id}`);
  await loadLanches();
};

  return (
    <>
      <h1 className="mb-4">Lanches / Combos</h1>

      <div className="row">
        {/* Formulário */}
        <div className="col-md-5">
          <h4>{editingId ? "Editar Lanche" : "Novo Lanche"}</h4>
          <form onSubmit={handleSubmit} className="row g-3">
            <div className="col-12">
              <Input
                id="nome"
                name="nome"
                value={form.nome}
                onChange={handleChange}
                placeholder="Nome do combo"
                error={errors.nome}
              />
            </div>

            <div className="col-12">
              <label className="form-label" htmlFor="descricao">
                Descrição
              </label>
              <textarea
                id="descricao"
                name="descricao"
                className={`form-control ${
                  errors.descricao ? "is-invalid" : ""
                }`}
                value={form.descricao}
                onChange={handleChange}
              />
              {errors.descricao && (
                <div className="invalid-feedback">{errors.descricao}</div>
              )}
            </div>

            <div className="col-md-6">
              <Input
                id="valorUnitario"
                name="valorUnitario"
                type="number"
                value={form.valorUnitario}
                onChange={handleChange}
                placeholder="Valor unitário (R$)"
                error={errors.valorUnitario}
              />
            </div>

            <div className="col-md-6">
              <Input
                id="qtdInicial"
                name="qtdInicial"
                type="number"
                value={form.qtdInicial}
                onChange={handleChange}
                placeholder="Estoque inicial"
                error={errors.qtdInicial}
              />
            </div>

            <div className="col-12 d-flex gap-2">
              <Button
                type="submit"
                label={editingId ? "Salvar alterações" : "Cadastrar Lanche"}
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
          <h4 className="mb-3">Lanches cadastrados</h4>
          <table className="table table-striped">
            <thead>
              <tr>
                <th>Nome</th>
                <th>Descrição</th>
                <th>Valor (R$)</th>
                <th>Qtd. Inicial</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {lanches.map((lanche) => (
                <tr key={lanche.id}>
                  <td>{lanche.nome}</td>
                  <td>{lanche.descricao}</td>
                  <td>{lanche.valorUnitario.toFixed(2)}</td>
                  <td>{lanche.qtdInicial}</td>
                  <td className="d-flex gap-2">
                    <button
                      className="btn btn-sm btn-outline-primary"
                      onClick={() => handleEdit(lanche)}
                    >
                      <i className="bi bi-pencil"></i>
                    </button>
                    <button
                      className="btn btn-sm btn-danger"
                      onClick={() => handleDelete(lanche.id)}
                    >
                      <i className="bi bi-trash"></i>
                    </button>
                  </td>
                </tr>
              ))}
              {lanches.length === 0 && (
                <tr>
                  <td colSpan={5}>Nenhum lanche cadastrado.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};