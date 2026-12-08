/**
 * Registro de erros no servidor (aparece nos logs da Vercel).
 * A pessoa vê uma mensagem curta em português; aqui fica o motivo real, para dar para investigar.
 */
export function logErro(contexto: string, erro: unknown): void {
  const e = (erro ?? {}) as { code?: unknown; message?: unknown; details?: unknown; hint?: unknown; cause?: unknown };
  const detalhe =
    erro instanceof Error
      ? { message: erro.message, cause: erro.cause }
      : { code: e.code, message: e.message, details: e.details, hint: e.hint };
  console.error(`[erro] ${contexto}`, detalhe);
}

/** Registra o erro e devolve a resposta amigável: `if (error) return falha("contexto", error, { aviso })`. */
export function falha<T>(contexto: string, erro: unknown, resposta: T): T {
  logErro(contexto, erro);
  return resposta;
}
