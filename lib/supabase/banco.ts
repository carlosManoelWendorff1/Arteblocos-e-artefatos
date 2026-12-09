import type { Database } from "./database.types";

// O gerador do Supabase declara todo argumento de função como obrigatório e não nulo, mas as
// funções do banco aceitam null (ex.: p_id null = criar). Este tipo só relaxa isso.
type Nulavel<T> = { [K in keyof T]: T[K] | null };
type Funcoes = Database["public"]["Functions"];

export type Banco = Omit<Database, "public"> & {
  public: Omit<Database["public"], "Functions"> & {
    Functions: { [F in keyof Funcoes]: Omit<Funcoes[F], "Args"> & { Args: Nulavel<Funcoes[F]["Args"]> } };
  };
};
