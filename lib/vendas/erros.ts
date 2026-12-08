import { AVISO_SUMIU } from "@/lib/supabase/linhas";

type ErroBanco = { code?: string; message: string };

/** Traduz os códigos próprios do salvar_venda (ver migração 20261213120000) em aviso para a pessoa. */
export function avisoErroVenda(error: ErroBanco): string {
  if (error.code === "P0002") return AVISO_SUMIU;
  if (error.code === "AV001") return "Esta venda foi cancelada e não pode mais ser editada.";
  if (error.code === "AV002")
    return "Outra pessoa alterou esta venda enquanto você editava. Recarregue a página para ver a versão nova e refaça a mudança.";
  return "Não foi possível salvar a venda. Tente de novo.";
}

/** O mesmo formulário foi enviado de novo (chave_envio repetida): o primeiro envio já gravou. */
export function envioRepetido(error: ErroBanco): boolean {
  return error.code === "23505";
}
