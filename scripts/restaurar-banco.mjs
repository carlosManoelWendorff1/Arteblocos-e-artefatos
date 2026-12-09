// Parte do banco da restauração (usada por restaurar-backup.mjs). Tudo numa transação só:
// estrutura (se o projeto estiver vazio), dados e conferência. Se qualquer passo falhar antes do
// commit, o Postgres desfaz tudo, inclusive a estrutura (DDL também é transacional no Postgres).

/**
 * @param {{ query: (sql: string) => Promise<{ rows: any[] }> }} cliente conexão pg já aberta
 * @param {{ schema: string; dados: string }} arquivos conteúdo de schema.sql e dados.sql
 * @returns {Promise<{ produtos: number; vendas: number; clientes: number }>}
 */
export async function restaurarBanco(cliente, arquivos) {
  let contagem;
  try {
    await cliente.query("begin");
    const { rows } = await cliente.query("select to_regclass('public.vendas') is not null as existe");
    // Num projeto que já tem as tabelas, as migrações já cuidaram da estrutura.
    if (!rows[0].existe) await cliente.query(arquivos.schema);
    // Desliga as checagens de chave estrangeira durante a carga (a ordem das tabelas no arquivo não importa).
    await cliente.query("set local session_replication_role = replica");
    const { rows: tabelas } = await cliente.query(
      "select format('%I.%I', schemaname, tablename) as nome from pg_tables where schemaname = 'public'",
    );
    if (tabelas.length) await cliente.query(`truncate ${tabelas.map((t) => t.nome).join(", ")} cascade`);
    await cliente.query(arquivos.dados);
    const contar = async (t) => (await cliente.query(`select count(*)::int as n from public.${t}`)).rows[0].n;
    contagem = { produtos: await contar("produtos"), vendas: await contar("vendas"), clientes: await contar("clientes") };
  } catch (erro) {
    await cliente.query("rollback").catch(() => {});
    throw new Error(`A restauração falhou e nada foi alterado no banco: ${erro.message}`, { cause: erro });
  }
  try {
    await cliente.query("commit");
  } catch (erro) {
    throw new Error(`O commit falhou: confira o banco antes de tentar de novo (${erro.message})`, { cause: erro });
  }
  return contagem;
}
