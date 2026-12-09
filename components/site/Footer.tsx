import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import type { EmpresaConfig } from "@/lib/types";
import { urlFoto } from "@/lib/fotos";
import { linkFacebook } from "@/lib/seo";
import { contatosWhatsApp } from "@/lib/whatsapp";

export function Footer({ empresa }: { empresa: EmpresaConfig }) {
  const instagram = empresa.instagram?.replace(/^@/, "");
  const facebook = linkFacebook(empresa.facebook);
  return (
    <footer className="mt-auto bg-verde-escuro text-verde-claro">
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-10 pb-28 md:grid-cols-3 md:pb-10">
        <div className="flex flex-col gap-3">
          <Logo variant="branco" />
          <p className="text-sm opacity-80">Pisantes, bancos, capas de muro, vasos e blocos de cimento feitos à mão em Jaraguá do Sul/SC.</p>
        </div>
        <div className="flex flex-col gap-1.5 text-[15px]">
          <h2 className="mb-1 font-display text-2xl font-semibold text-superficie">Contato</h2>
          {contatosWhatsApp(empresa).map((c) => (
            <a key={c.href} className="underline-offset-4 hover:underline" href={c.href} target="_blank" rel="noopener noreferrer">
              WhatsApp {c.telefone}
              {c.nome ? ` — ${c.nome}` : ""}
            </a>
          ))}
          {empresa.email && <a className="underline-offset-4 hover:underline" href={`mailto:${empresa.email}`}>{empresa.email}</a>}
          {instagram && (
            <a className="underline-offset-4 hover:underline" href={`https://instagram.com/${instagram}`} target="_blank" rel="noopener noreferrer">
              @{instagram}
            </a>
          )}
          {facebook && (
            <a className="underline-offset-4 hover:underline" href={facebook} target="_blank" rel="noopener noreferrer">
              Facebook
            </a>
          )}
        </div>
        <div className="flex flex-col gap-1.5 text-[15px]">
          <h2 className="mb-1 font-display text-2xl font-semibold text-superficie">Onde estamos</h2>
          {empresa.endereco && <address className="not-italic">{empresa.endereco}</address>}
          <Link href="/catalogo" className="underline-offset-4 hover:underline">Catálogo</Link>
          <Link href="/sobre" className="underline-offset-4 hover:underline">Sobre nós</Link>
          <Link href="/contato" className="underline-offset-4 hover:underline">Contato</Link>
        </div>
      </div>
      <p className="border-t border-white/10 py-4 text-center text-xs opacity-60">
        arteblocos e artefatos — produção artesanal
        {empresa.cnpj ? ` · CNPJ ${empresa.cnpj}` : ""}
      </p>
      {empresa.credito_nome && <Credito nome={empresa.credito_nome} link={empresa.credito_link} logo={empresa.credito_logo} />}
    </footer>
  );
}

/** "Site feito por" — quem desenvolveu o site, configurado em Configurações → Quem fez o site. */
function Credito({ nome, link, logo }: { nome: string; link: string | null; logo: string | null }) {
  const conteudo = (
    <>
      {logo && (
        // eslint-disable-next-line @next/next/no-img-element -- logo pequeno, tamanho livre
        <img src={urlFoto(logo)} alt="" className="h-6 w-auto" loading="lazy" />
      )}
      <span>{nome}</span>
    </>
  );
  return (
    <p className="flex items-center justify-center gap-2 pb-24 text-xs opacity-60 md:pb-4">
      Site feito por
      {link ? (
        <a href={link} target="_blank" rel="noopener" className="inline-flex items-center gap-2 underline-offset-4 hover:underline hover:opacity-100">
          {conteudo}
        </a>
      ) : (
        <span className="inline-flex items-center gap-2">{conteudo}</span>
      )}
    </p>
  );
}
