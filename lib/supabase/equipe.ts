/** Resposta do banco sobre a pessoa logada: da equipe, fora da equipe, ou não deu para saber. */
export type SituacaoEquipe = "equipe" | "fora" | "erro";

type ComRpc = { rpc: (fn: "e_da_equipe") => PromiseLike<{ data: unknown; error: unknown }> };

/**
 * Único lugar que decide se quem está logado é da equipe (função e_da_equipe no banco).
 * Falha de conexão vira "erro" — nunca "fora" —, para não deslogar ninguém por um engasgo do banco.
 */
export async function situacaoEquipe(db: ComRpc): Promise<SituacaoEquipe> {
  const { data, error } = await db.rpc("e_da_equipe");
  if (error) {
    console.error("e_da_equipe falhou", error);
    return "erro";
  }
  return data === true ? "equipe" : "fora";
}
