import Link from "next/link";

type Props = {
  href: string;
  titulo: string;
  subtitulo: string;
  cor?: "terracota" | "verde";
  icone: React.ReactNode;
  novaAba?: boolean;
};

export function BigAction({ href, titulo, subtitulo, cor = "terracota", icone, novaAba = false }: Props) {
  const cores = cor === "terracota" ? "bg-terracota text-superficie" : "bg-verde text-superficie";
  const conteudo = (
    <>
      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md bg-white/15">{icone}</span>
      <span className="flex flex-col">
        <span className="font-display text-[30px] leading-none font-semibold">{titulo}</span>
        <span className="text-[16px] opacity-90">{subtitulo}</span>
      </span>
    </>
  );
  const classe = `flex min-h-24 items-center gap-4 rounded-lg p-5 shadow-sm transition hover:brightness-105 ${cores}`;
  return novaAba ? (
    <a href={href} target="_blank" rel="noopener" className={classe}>{conteudo}</a>
  ) : (
    <Link href={href} className={classe}>{conteudo}</Link>
  );
}
