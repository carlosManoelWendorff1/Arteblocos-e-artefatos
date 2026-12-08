import Image from "next/image";
import { Monograma } from "@/components/brand/Monograma";
import { urlFoto } from "@/lib/fotos";
import type { FotoProduto } from "@/lib/types";

type Props = { foto: FotoProduto | null; alt: string; sizes: string; prioridade?: boolean };

/** Preenche o pai (que deve ser `relative` com proporção definida). Sem foto, mostra o monograma. */
export function FotoOuPlaceholder({ foto, alt, sizes, prioridade = false }: Props) {
  if (!foto) {
    return (
      <div data-testid="foto-placeholder" role="img" aria-label={`${alt} — foto em breve`} className="absolute inset-0 flex items-center justify-center bg-terracota-claro">
        <Monograma className="h-1/3 w-auto text-terracota/45" />
      </div>
    );
  }
  return (
    <div className="absolute inset-0 bg-terracota-claro">
      <Image
        src={urlFoto(foto.caminho)}
        alt={alt}
        fill
        sizes={sizes}
        priority={prioridade}
        className={foto.tipo === "estudio" ? "object-contain p-[6%]" : "object-cover"}
      />
    </div>
  );
}
