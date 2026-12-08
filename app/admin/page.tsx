import { exigirUsuario } from "@/lib/supabase/admin-guard";
import { saudacao } from "@/lib/saudacao";

export const instant = false;

export default async function AdminInicio() {
  const usuario = await exigirUsuario("/admin");
  return (
    <header className="bg-verde px-5 py-4">
      <h1 className="font-display text-4xl font-semibold text-superficie">
        {saudacao()}, {usuario.nome}!
      </h1>
    </header>
  );
}
