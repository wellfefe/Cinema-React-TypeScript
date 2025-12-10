export type TipoIngresso = "INTEIRA" | "MEIA";

export interface Ingresso {
  id?: string;
  sessaoId: string;
  tipo: TipoIngresso;
  valor: number;
}