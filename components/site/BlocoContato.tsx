import { linkFacebook } from "@/lib/seo";
import type { EmpresaConfig } from "@/lib/types";
import { contatosWhatsApp } from "@/lib/whatsapp";
import { IconeWhatsApp } from "./IconeWhatsApp";

/** Números de WhatsApp, e-mail, redes e endereço com mapa. Usado no início e na página de contato. */
export function BlocoContato({ empresa }: { empresa: EmpresaConfig }) {
  const contatos = contatosWhatsApp(empresa);
  const instagram = empresa.instagram?.replace(/^@/, "");
  const facebook = linkFacebook(empresa.facebook);
  const mapa = empresa.endereco
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(empresa.endereco)}`
    : null;
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="flex flex-col gap-4 rounded-lg border border-borda bg-superficie p-5">
        <h2 className="font-display text-[30px] leading-none font-semibold text-verde">WhatsApp</h2>
        <ul className="flex flex-col gap-3">
          {contatos.map((c) => (
            <li key={c.href}>
              <a
                href={c.href}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[60px] items-center gap-3 rounded-md bg-whatsapp px-4 py-2 text-verde-escuro transition hover:brightness-95"
              >
                <IconeWhatsApp className="h-7 w-7 shrink-0" />
                <span className="flex flex-col leading-tight">
                  {c.nome && <span className="text-sm font-medium">{c.nome}</span>}
                  <span className="text-lg font-semibold">{c.telefone}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
        {(empresa.email || instagram || empresa.facebook) && (
          <ul className="flex flex-col gap-1.5 border-t border-borda pt-4 text-[17px]">
            {empresa.email && (
              <li>
                E-mail:{" "}
                <a className="font-medium text-terracota-escuro hover:underline" href={`mailto:${empresa.email}`}>{empresa.email}</a>
              </li>
            )}
            {instagram && (
              <li>
                Instagram:{" "}
                <a className="font-medium text-terracota-escuro hover:underline" href={`https://instagram.com/${instagram}`} target="_blank" rel="noopener noreferrer">
                  @{instagram}
                </a>
              </li>
            )}
            {empresa.facebook && (
              <li>
                Facebook:{" "}
                {facebook ? (
                  <a className="font-medium text-terracota-escuro hover:underline" href={facebook} target="_blank" rel="noopener noreferrer">
                    {/^https?:/i.test(empresa.facebook) ? "nossa página" : empresa.facebook}
                  </a>
                ) : (
                  <span className="font-medium">{empresa.facebook}</span>
                )}
              </li>
            )}
          </ul>
        )}
      </div>
      {mapa && (
        <a
          href={mapa}
          target="_blank"
          rel="noopener noreferrer"
          className="group relative flex min-h-56 flex-col justify-end overflow-hidden rounded-lg bg-verde p-5 text-superficie"
        >
          <div aria-hidden className="textura-marca absolute inset-0 opacity-[0.08]" />
          <span className="relative text-sm text-verde-claro">Onde estamos</span>
          <span className="relative text-lg">{empresa.endereco}</span>
          <span className="relative mt-2 font-semibold text-terracota-claro group-hover:underline">Abrir no mapa</span>
        </a>
      )}
    </div>
  );
}
