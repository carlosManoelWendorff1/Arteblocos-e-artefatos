// URL do Postgres com a senha codificada (a senha pode ter caracteres como "@").
export function urlBanco(bruta) {
  if (!bruta) throw new Error("SUPABASE_DB_URL não definida");
  const m = bruta.match(/^(postgres(?:ql)?:\/\/)([^:]+):(.*)@([^@]+)$/);
  if (!m) throw new Error("SUPABASE_DB_URL em formato inesperado");
  const [, esquema, usuario, senha, resto] = m;
  return `${esquema}${usuario}:${encodeURIComponent(decodeURIComponent(senha))}@${resto}`;
}
