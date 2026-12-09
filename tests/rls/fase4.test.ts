// Fase 4: B9 reordenar numa chamada só; B6 perfis só leitura para quem está logado.
import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, expect, it } from "vitest";
import { semErro } from "../sem-erro";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const chave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const logado = createClient(url, chave, { auth: { persistSession: false } });
const visitante = createClient(url, chave, { auth: { persistSession: false } });
const admin = createClient(url, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
const MARCA = "teste-rls-reordenar";
let ids: string[] = [];

beforeAll(async () => {
  const { error } = await logado.auth.signInWithPassword({ email: process.env.E2E_EMAIL!, password: process.env.E2E_SENHA! });
  if (error) throw error;
  const { data } = await semErro(
    admin.from("perguntas_frequentes").insert([1, 2, 3].map((n) => ({ pergunta: `${MARCA} ${n}`, resposta: "r", ordem: 900 + n }))).select("id, ordem").order("ordem"),
  );
  ids = data!.map((p) => p.id);
});

afterAll(async () => {
  await semErro(admin.from("perguntas_frequentes").delete().like("pergunta", `${MARCA}%`));
});

it("equipe reordena as perguntas de uma vez", async () => {
  const nova = [ids[2], ids[0], ids[1]];
  expect((await logado.rpc("reordenar_perguntas", { p_ids: nova })).error).toBeNull();
  const { data } = await logado.from("perguntas_frequentes").select("id").in("id", ids).order("ordem");
  expect(data!.map((p) => p.id)).toEqual(nova);
});

it("visitante não reordena", async () => {
  const { error } = await visitante.rpc("reordenar_perguntas", { p_ids: ids });
  expect(error).not.toBeNull();
});

// B6: ninguém logado altera perfis pela API (o app não usa; só o painel/service_role).
it("usuário logado não tem permissão de alterar perfis", async () => {
  const { data: u } = await logado.auth.getUser();
  const { error } = await logado.from("perfis").update({ nome: "x" }).eq("id", u.user!.id);
  expect(error?.code).toBe("42501");
});
