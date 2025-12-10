import { useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { z } from "zod";
import { api } from "../../services/api";
import type { Sala } from "../../models/Sala";
import { Input } from "../../components/Input";
import { Button } from "../../components/Button";

const salaSchema = z.object({
  numero: z
    .string()
    .min(1, "Número é obrigatório.")
    .refine((v) => Number(v) > 0, "Número deve ser maior que 0."),
  capacidadeMaxima: z
    .string()
    .min(1, "Capacidade é obrigatória.")
    .refine((v) => Number(v) > 0, "Capacidade deve ser maior que 0."),
});

type SalaFormData = z.input<typeof salaSchema>;

export const SalasPage = () => {
  const [salas, setSalas] = useState<Sala[]>([]);
  const [form, setForm] = useState<SalaFormData>({
    numero: "",
    capacidadeMaxima: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [editingId, setEditingId] = useState<string | null>(null);

  const resetForm = () => {
    setForm({
      numero: "",
      capacidadeMaxima: "",
    });
    setErrors({});
    setEditingId(null);
  };

  const loadSalas = async () => {
    const res = await api.get<Sala[]>("/salas");
    setSalas(res.data);
  };

  useEffect(() => {
    loadSalas();
  }, []);

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    const result = salaSchema.safeParse(form);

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

    const payload: Sala = {
      numero: Number(result.data.numero),
      capacidadeMaxima: Number(result.data.capacidadeMaxima),
    };

    if (editingId) {
      await api.put(`/salas/${editingId}`, payload);
    } else {
      await api.post("/salas", payload);
    }

    resetForm();
    await loadSalas();
  };

  const handleDelete = async (id?: string) => {
    if (!id) return;
    if (!confirm("Tem certeza que deseja excluir esta sala?")) return;
    await api.delete(`/salas/${id}`);
    await loadSalas();
  };

  const handleEdit = (sala: Sala) => {
    if (!sala.id) return;
    setEditingId(sala.id);
    setForm({
      numero: String(sala.numero),
      capacidadeMaxima: String(sala.capacidadeMaxima),
    });
    setErrors({});
  };

  return (
    <>
      <h1 className="mb-4">Módulo de Salas</h1>

      <div className="row">
        {/* Formulário */}
        <div className="col-md-4">
          <h4>{editingId ? "Editar Sala" : "Nova Sala"}</h4>
          <form onSubmit={handleSubmit} className="row g-3">
            <div className="col-12">
              <Input
                id="numero"
                name="numero"
                type="number"
                value={form.numero}
                onChange={handleChange}
                placeholder="Número da sala"
                error={errors.numero}
              />
            </div>
            <div className="col-12">
              <Input
                id="capacidadeMaxima"
                name="capacidadeMaxima"
                type="number"
                value={form.capacidadeMaxima}
                onChange={handleChange}
                placeholder="Capacidade máxima"
                error={errors.capacidadeMaxima}
              />
            </div>
            <div className="col-12 d-flex gap-2">
              <Button
                type="submit"
                label={editingId ? "Salvar alterações" : "Cadastrar Sala"}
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
        <div className="col-md-8">
          <h4 className="mb-3">Salas cadastradas</h4>
          <table className="table table-striped">
            <thead>
              <tr>
                <th>Número</th>
                <th>Capacidade</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {salas.map((sala) => (
                <tr key={sala.id}>
                  <td>{sala.numero}</td>
                  <td>{sala.capacidadeMaxima}</td>
                  <td className="d-flex gap-2">
                    <button
                      className="btn btn-sm btn-outline-primary"
                      onClick={() => handleEdit(sala)}
                      title="Editar sala"
                    >
                      <i className="bi bi-pencil"></i>
                    </button>
                    <button
                      className="btn btn-sm btn-danger"
                      onClick={() => handleDelete(sala.id)}
                      title="Excluir sala"
                    >
                      <i className="bi bi-trash"></i>
                    </button>
                  </td>
                </tr>
              ))}
              {salas.length === 0 && (
                <tr>
                  <td colSpan={3}>Nenhuma sala cadastrada.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};