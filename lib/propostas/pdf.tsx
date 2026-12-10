import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { Document, Image, Page, renderToBuffer, StyleSheet, Text, View } from "@react-pdf/renderer";
import sharp from "sharp";
import type { PropostaDetalhe } from "@/lib/data/propostas";
import { formatarData } from "@/lib/datas";
import { formatarCpfCnpj } from "@/lib/documento";
import { formatarMedidas, formatarReais } from "@/lib/format";
import { urlFoto } from "@/lib/fotos";
import { logErro } from "@/lib/log";
import type { EmpresaConfig } from "@/lib/types";
import { formatarTelefone } from "@/lib/whatsapp";
import { ROTULO_FRETE } from "./calculo";

// Cores da marca (docs/design/README.md).
const COR = { verde: "#3F4E41", terracota: "#D18A5C", terracotaClaro: "#F3E1D4", texto: "#2A302B", suave: "#5F665F", borda: "#DDD8D0", fundo: "#F6F4F0" };

const s = StyleSheet.create({
  pagina: { paddingTop: 36, paddingBottom: 56, paddingHorizontal: 40, fontFamily: "Helvetica", fontSize: 10, color: COR.texto, lineHeight: 1.4 },
  topo: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingBottom: 12, borderBottomWidth: 2, borderBottomColor: COR.terracota },
  logo: { width: 64, height: 64 },
  contatos: { alignItems: "flex-end", fontSize: 9, color: COR.suave },
  marca: { fontFamily: "Helvetica-Bold", fontSize: 12, color: COR.verde },
  titulo: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", marginTop: 18, marginBottom: 12 },
  h1: { fontFamily: "Helvetica-Bold", fontSize: 20, color: COR.verde },
  datas: { alignItems: "flex-end", fontSize: 10 },
  caixa: { backgroundColor: COR.fundo, borderRadius: 4, padding: 10, marginBottom: 14 },
  rotulo: { fontSize: 8, color: COR.suave, marginBottom: 2 },
  forte: { fontFamily: "Helvetica-Bold" },
  tabela: { borderTopWidth: 1, borderTopColor: COR.borda },
  linha: { flexDirection: "row", alignItems: "center", paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: COR.borda },
  cab: { flexDirection: "row", paddingVertical: 5, fontSize: 8, color: COR.suave },
  foto: { width: 44, height: 44, marginRight: 8, objectFit: "contain", backgroundColor: COR.terracotaClaro, borderRadius: 3 },
  semFoto: { width: 44, height: 44, marginRight: 8, backgroundColor: COR.terracotaClaro, borderRadius: 3 },
  colProduto: { flex: 1, flexDirection: "row", alignItems: "center" },
  colQtd: { width: 40, textAlign: "center" },
  colValor: { width: 72, textAlign: "right" },
  totais: { alignSelf: "flex-end", width: 220, marginTop: 10, marginBottom: 16 },
  totalLinha: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 2 },
  totalFinal: { flexDirection: "row", justifyContent: "space-between", marginTop: 4, paddingTop: 6, borderTopWidth: 1.5, borderTopColor: COR.verde },
  totalValor: { fontFamily: "Helvetica-Bold", fontSize: 14, color: COR.verde },
  secao: { marginBottom: 12 },
  h2: { fontFamily: "Helvetica-Bold", fontSize: 11, color: COR.verde, marginBottom: 4 },
  acordo: { marginTop: 18, paddingTop: 12, borderTopWidth: 1, borderTopColor: COR.borda },
  assinaturas: { flexDirection: "row", gap: 24, marginTop: 30 },
  assinatura: { flex: 1, borderTopWidth: 1, borderTopColor: COR.texto, paddingTop: 4, fontSize: 8, color: COR.suave, textAlign: "center" },
  rodape: { position: "absolute", bottom: 24, left: 40, right: 40, flexDirection: "row", justifyContent: "space-between", fontSize: 8, color: COR.suave },
});

type Imagem = { data: Buffer; format: "png" };

/** O react-pdf não lê WebP: a foto vira PNG pequena (e leve) antes de entrar no PDF. */
async function fotoParaPdf(caminho: string): Promise<Imagem | null> {
  try {
    const resp = await fetch(urlFoto(caminho), { signal: AbortSignal.timeout(8000) });
    if (!resp.ok) return null;
    const png = await sharp(Buffer.from(await resp.arrayBuffer())).resize(160, 160, { fit: "inside" }).png().toBuffer();
    return { data: png, format: "png" };
  } catch (e) {
    logErro("propostas.pdf.foto", e);
    return null;
  }
}

async function logo(): Promise<Imagem | null> {
  try {
    return { data: await readFile(path.join(process.cwd(), "public/brand/logo-verde.png")), format: "png" };
  } catch (e) {
    logErro("propostas.pdf.logo", e);
    return null;
  }
}

function Secao({ titulo, texto }: { titulo: string; texto: string | null }) {
  if (!texto?.trim()) return null;
  return (
    <View style={s.secao} wrap={false}>
      <Text style={s.h2}>{titulo}</Text>
      <Text>{texto.trim()}</Text>
    </View>
  );
}

function PropostaPdf({ p, empresa, marca, fotos }: { p: PropostaDetalhe; empresa: EmpresaConfig; marca: Imagem | null; fotos: (Imagem | null)[] }) {
  const contatos = [
    `WhatsApp ${formatarTelefone(empresa.whatsapp)}`,
    empresa.email,
    empresa.instagram,
    empresa.endereco,
    empresa.cnpj ? `CNPJ ${formatarCpfCnpj(empresa.cnpj)}` : null,
  ].filter(Boolean) as string[];
  const c = p.cliente;

  return (
    <Document title={`Proposta ${p.numero}`} author="arteblocos e artefatos" language="pt-BR">
      <Page size="A4" style={s.pagina}>
        <View style={s.topo} fixed>
          {/* eslint-disable-next-line jsx-a11y/alt-text -- Image do react-pdf não tem alt */}
          {marca ? <Image src={marca} style={s.logo} /> : <Text style={s.marca}>arteblocos e artefatos</Text>}
          <View style={s.contatos}>
            <Text style={s.marca}>arteblocos e artefatos</Text>
            {contatos.map((t) => (
              <Text key={t}>{t}</Text>
            ))}
          </View>
        </View>

        <View style={s.titulo}>
          <Text style={s.h1}>Proposta nº {p.numero}</Text>
          <View style={s.datas}>
            <Text>Data: {formatarData(p.data)}</Text>
            <Text style={s.forte}>Válida até {formatarData(p.validade)}</Text>
          </View>
        </View>

        {c && (
          <View style={s.caixa}>
            <Text style={s.rotulo}>Cliente</Text>
            <Text style={s.forte}>{c.nome}</Text>
            {[c.telefone ? formatarTelefone(c.telefone) : null, c.cpf_cnpj ? formatarCpfCnpj(c.cpf_cnpj) : null, c.endereco].filter(Boolean).map((t) => (
              <Text key={t}>{t}</Text>
            ))}
          </View>
        )}

        <View style={s.cab}>
          <Text style={{ flex: 1 }}>Produto</Text>
          <Text style={s.colQtd}>Qtd.</Text>
          <Text style={s.colValor}>Valor un.</Text>
          <Text style={s.colValor}>Subtotal</Text>
        </View>
        <View style={s.tabela}>
          {p.itens.map((i, n) => {
            const medidas = formatarMedidas(i);
            return (
              <View key={i.produto_id} style={s.linha} wrap={false}>
                <View style={s.colProduto}>
                  {/* eslint-disable-next-line jsx-a11y/alt-text -- Image do react-pdf não tem alt */}
                  {fotos[n] ? <Image src={fotos[n]!} style={s.foto} /> : <View style={s.semFoto} />}
                  <View style={{ flex: 1 }}>
                    <Text style={s.forte}>{i.nome}</Text>
                    {medidas && <Text style={{ color: COR.suave }}>{medidas}</Text>}
                  </View>
                </View>
                <Text style={s.colQtd}>{i.quantidade}</Text>
                <Text style={s.colValor}>{formatarReais(i.valor_unitario)}</Text>
                <Text style={s.colValor}>{formatarReais(i.quantidade * i.valor_unitario)}</Text>
              </View>
            );
          })}
        </View>

        <View style={s.totais} wrap={false}>
          <View style={s.totalLinha}>
            <Text>Produtos</Text>
            <Text>{formatarReais(p.total_produtos)}</Text>
          </View>
          <View style={s.totalLinha}>
            <Text>{p.frete_tipo === "cobrado" ? "Frete" : ROTULO_FRETE[p.frete_tipo]}</Text>
            <Text>{p.frete_tipo === "cobrado" ? formatarReais(p.frete_valor) : "—"}</Text>
          </View>
          <View style={s.totalFinal}>
            <Text style={s.forte}>Total</Text>
            <Text style={s.totalValor}>{formatarReais(p.total)}</Text>
          </View>
        </View>

        <Secao titulo="Entrega" texto={p.entrega_texto} />
        <Secao titulo="Pagamento" texto={p.pagamento_texto} />
        <Secao titulo="Como trabalhamos" texto={p.texto_explicativo} />
        <Secao titulo="Observações" texto={p.observacao} />

        <View style={s.acordo} wrap={false}>
          <Text style={s.h2}>De acordo</Text>
          <Text style={{ color: COR.suave }}>Aprovo esta proposta nas condições acima.</Text>
          <View style={s.assinaturas}>
            <Text style={s.assinatura}>Nome</Text>
            <Text style={s.assinatura}>Assinatura</Text>
            <Text style={s.assinatura}>Data</Text>
          </View>
        </View>

        <View style={s.rodape} fixed>
          <Text>Proposta nº {p.numero} · válida até {formatarData(p.validade)}</Text>
          <Text render={({ pageNumber, totalPages }) => `Página ${pageNumber} de ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}

export async function gerarPdfProposta(p: PropostaDetalhe, empresa: EmpresaConfig): Promise<Buffer> {
  const [marca, ...fotos] = await Promise.all([logo(), ...p.itens.map((i) => (i.foto ? fotoParaPdf(i.foto) : Promise.resolve(null)))]);
  return renderToBuffer(<PropostaPdf p={p} empresa={empresa} marca={marca} fotos={fotos} />);
}
