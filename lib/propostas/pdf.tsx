import "server-only";
import {
  Document,
  Image,
  Page,
  Path,
  Rect,
  renderToBuffer,
  StyleSheet,
  Svg,
  Text,
  TextInput,
  View,
} from "@react-pdf/renderer";
import sharp from "sharp";
import type { PadroesProposta, PropostaDetalhe } from "@/lib/data/propostas";
import { formatarData } from "@/lib/datas";
import { formatarCpfCnpj } from "@/lib/documento";
import { formatarMedidas, formatarReais } from "@/lib/format";
import { urlFoto } from "@/lib/fotos";
import { logErro } from "@/lib/log";
import { mascaraCep } from "@/lib/mascaras";
import type { EmpresaConfig } from "@/lib/types";
import { formatarTelefone } from "@/lib/whatsapp";
import { ROTULO_FRETE } from "./calculo";

// Cores da marca (docs/design/README.md). O terracota aparece só no monograma e nos fios.
const COR = {
  verde: "#3F4E41",
  terracota: "#D18A5C",
  terracotaClaro: "#F3E1D4",
  texto: "#2A302B",
  suave: "#5F665F",
  borda: "#DDD8D0",
};
const MARGEM = 44;

const s = StyleSheet.create({
  pagina: {
    paddingTop: 40,
    paddingBottom: 60,
    paddingHorizontal: MARGEM,
    fontFamily: "Helvetica",
    fontSize: 9.5,
    color: COR.texto,
    lineHeight: 1.45,
  },

  topo: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  marca: { flexDirection: "row", alignItems: "center", gap: 10 },
  nomeMarca: {
    fontFamily: "Helvetica-Bold",
    fontSize: 15,
    color: COR.verde,
    lineHeight: 1.1,
  },
  slogan: {
    fontFamily: "Helvetica-Oblique",
    fontSize: 8,
    color: COR.suave,
    letterSpacing: 1.2,
  },
  doc: { alignItems: "flex-end" },
  docTitulo: {
    fontFamily: "Helvetica-Bold",
    fontSize: 20,
    color: COR.verde,
    lineHeight: 1.1,
  },
  docData: { color: COR.suave, marginTop: 2 },
  fio: {
    height: 2,
    backgroundColor: COR.terracota,
    width: 56,
    marginTop: 16,
    marginBottom: 18,
  },

  partes: { flexDirection: "row", gap: 28, marginBottom: 22 },
  parte: { flex: 1 },
  rotulo: { fontSize: 8, color: COR.suave, marginBottom: 3 },
  forte: { fontFamily: "Helvetica-Bold" },

  cab: {
    flexDirection: "row",
    paddingBottom: 5,
    borderBottomWidth: 1,
    borderBottomColor: COR.texto,
    fontSize: 8,
    color: COR.suave,
  },
  linha: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 7,
    borderBottomWidth: 0.75,
    borderBottomColor: COR.borda,
  },
  foto: {
    width: 46,
    height: 46,
    marginRight: 10,
    objectFit: "contain",
    backgroundColor: COR.terracotaClaro,
  },
  colProduto: { flex: 1, flexDirection: "row", alignItems: "center" },
  colQtd: { width: 44, textAlign: "center" },
  colValor: { width: 76, textAlign: "right" },

  contas: { alignSelf: "flex-end", width: 236, marginTop: 10 },
  conta: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 2,
    paddingHorizontal: 12,
    color: COR.suave,
  },
  bloco: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: COR.verde,
    color: "#FFFFFF",
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginTop: 6,
  },
  blocoValor: { fontFamily: "Helvetica-Bold", fontSize: 17 },

  duas: { flexDirection: "row", gap: 28, marginTop: 24 },
  secao: { marginBottom: 14 },
  metade: { flex: 1 },
  h2: {
    fontFamily: "Helvetica-Bold",
    fontSize: 10.5,
    color: COR.verde,
    marginBottom: 4,
  },

  nota: {
    marginTop: 8,
    paddingTop: 14,
    borderTopWidth: 0.75,
    borderTopColor: COR.borda,
  },
  campos: {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: 20,
    rowGap: 10,
    marginTop: 8,
  },
  campo: { width: 243 },
  campoLargo: { width: 506 },
  entrada: {
    height: 20,
    borderBottomWidth: 0.75,
    borderBottomColor: COR.texto,
    fontSize: 10,
  },

  acordo: { marginTop: 22 },
  assinaturas: { flexDirection: "row", gap: 24, marginTop: 34 },
  assinatura: {
    flex: 1,
    borderTopWidth: 0.75,
    borderTopColor: COR.texto,
    paddingTop: 4,
    fontSize: 8,
    color: COR.suave,
  },

  rodape: {
    position: "absolute",
    bottom: 26,
    left: MARGEM,
    right: MARGEM,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 7.5,
    color: COR.suave,
  },
});

/** Monograma "a b f" da marca (o mesmo de components/brand/Monograma.tsx), só em terracota. */
function Monograma({ altura }: { altura: number }) {
  return (
    <Svg
      viewBox="0 0 138 148"
      style={{ height: altura, width: (altura * 138) / 148 }}
    >
      <Rect x={13} y={0} width={12} height={42} fill={COR.terracota} />
      <Rect x={0} y={53} width={64} height={12} fill={COR.terracota} />
      <Rect x={13} y={76} width={12} height={72} fill={COR.terracota} />
      <Rect x={43} y={0} width={12} height={148} fill={COR.terracota} />
      <Path
        fillRule="evenodd"
        d="M43 53H138V148H43Z M55 65V136H126V65Z"
        fill={COR.terracota}
      />
      <Rect x={68} y={76} width={47} height={47} fill={COR.terracota} />
    </Svg>
  );
}

type Imagem = { data: Buffer; format: "png" };

/** O react-pdf não lê WebP: a foto vira PNG pequena (e leve) antes de entrar no PDF. */
async function fotoParaPdf(caminho: string): Promise<Imagem | null> {
  try {
    const resp = await fetch(urlFoto(caminho), {
      signal: AbortSignal.timeout(8000),
    });
    if (!resp.ok) return null;
    const png = await sharp(Buffer.from(await resp.arrayBuffer()))
      .resize(180, 180, { fit: "inside" })
      .png()
      .toBuffer();
    return { data: png, format: "png" };
  } catch (e) {
    logErro("propostas.pdf.foto", e);
    return null;
  }
}

const dataLonga = new Intl.DateTimeFormat("pt-BR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

function Secao({ titulo, texto }: { titulo: string; texto: string | null }) {
  if (!texto?.trim()) return null;
  return (
    <View style={s.secao}>
      <Text style={s.h2}>{titulo}</Text>
      <Text>{texto.trim()}</Text>
    </View>
  );
}

/** Campo que o cliente preenche no próprio PDF (ou à mão, impresso). Já vem com o que temos. */
function Campo({
  nome,
  rotulo,
  valor,
  largo = false,
}: {
  nome: string;
  rotulo: string;
  valor: string;
  largo?: boolean;
}) {
  return (
    <View style={largo ? { width: "100%" } : s.campo}>
      <Text style={s.rotulo}>{rotulo}</Text>
      <View style={s.entrada}>
        <TextInput
          name={nome}
          value={valor}
          style={{ width: "100%", height: 19 }}
          fontSize={10}
        />
      </View>
    </View>
  );
}

type Props = {
  p: PropostaDetalhe;
  empresa: EmpresaConfig;
  textos: PadroesProposta;
  fotos: (Imagem | null)[];
};

function PropostaPdf({ p, empresa, textos, fotos }: Props) {
  const c = p.cliente;
  const contatos = [
    `WhatsApp ${formatarTelefone(empresa.whatsapp)}`,
    empresa.email,
    empresa.instagram,
    empresa.endereco,
    empresa.cnpj ? `CNPJ ${formatarCpfCnpj(empresa.cnpj)}` : null,
  ].filter(Boolean) as string[];
  const doCliente = c
    ? ([c.telefone ? formatarTelefone(c.telefone) : null, c.endereco].filter(
        Boolean,
      ) as string[])
    : [];

  return (
    <Document
      title={`Proposta ${p.numero}`}
      author="arteblocos e artefatos"
      language="pt-BR"
    >
      <Page size="A4" style={s.pagina}>
        <View style={s.topo}>
          <View style={s.marca}>
            <Monograma altura={40} />
            <View>
              <Text style={s.nomeMarca}>arteblocos e artefatos</Text>
              <Text style={s.slogan}>produção artesanal</Text>
            </View>
          </View>
          <View style={s.doc}>
            <Text style={s.docTitulo}>Proposta {p.numero}</Text>
            <Text style={s.docData}>
              {dataLonga.format(new Date(`${p.data}T00:00:00Z`))}
            </Text>
            <Text style={s.forte}>Válida até {formatarData(p.validade)}</Text>
          </View>
        </View>
        <View style={s.fio} />

        <View style={s.partes}>
          <View style={s.parte}>
            <Text style={s.rotulo}>Para</Text>
            <Text style={s.forte}>{c?.nome ?? "Cliente"}</Text>
            {doCliente.map((t) => (
              <Text key={t}>{t}</Text>
            ))}
          </View>
          <View style={s.parte}>
            <Text style={s.rotulo}>De</Text>
            {contatos.map((t) => (
              <Text key={t}>{t}</Text>
            ))}
          </View>
        </View>

        <View style={s.cab}>
          <Text style={{ flex: 1 }}>Produto</Text>
          <Text style={s.colQtd}>Qtd.</Text>
          <Text style={s.colValor}>Valor por peça</Text>
          <Text style={s.colValor}>Subtotal</Text>
        </View>
        {p.itens.map((i, n) => {
          const medidas = formatarMedidas(i);
          return (
            <View key={i.produto_id} style={s.linha} wrap={false}>
              <View style={s.colProduto}>
                {fotos[n] ? (
                  // eslint-disable-next-line jsx-a11y/alt-text -- Image do react-pdf não tem alt
                  <Image src={fotos[n]!} style={s.foto} />
                ) : (
                  <View style={s.foto} />
                )}
                <View style={{ flex: 1 }}>
                  <Text style={s.forte}>{i.nome}</Text>
                  {medidas && (
                    <Text style={{ color: COR.suave }}>{medidas}</Text>
                  )}
                </View>
              </View>
              <Text style={s.colQtd}>{i.quantidade}</Text>
              <Text style={s.colValor}>{formatarReais(i.valor_unitario)}</Text>
              <Text style={s.colValor}>
                {formatarReais(i.quantidade * i.valor_unitario)}
              </Text>
            </View>
          );
        })}

        <View style={s.contas} wrap={false}>
          <View style={s.conta}>
            <Text>Produtos</Text>
            <Text>{formatarReais(p.total_produtos)}</Text>
          </View>
          <View style={s.conta}>
            <Text>
              {p.frete_tipo === "cobrado"
                ? "Frete"
                : ROTULO_FRETE[p.frete_tipo]}
            </Text>
            <Text>
              {p.frete_tipo === "cobrado"
                ? formatarReais(p.frete_valor)
                : "sem custo"}
            </Text>
          </View>
          <View style={s.bloco}>
            <Text style={s.forte}>Total</Text>
            <Text style={s.blocoValor}>{formatarReais(p.total)}</Text>
          </View>
        </View>

        <View style={s.duas}>
          <View style={s.metade}>
            <Secao titulo="Entrega" texto={p.entrega_texto} />
          </View>
          <View style={s.metade}>
            <Secao titulo="Pagamento" texto={p.pagamento_texto} />
          </View>
        </View>
        <Secao titulo="Como trabalhamos" texto={p.texto_explicativo} />
        <Secao titulo="Observações" texto={p.observacao} />

        <View wrap={false}>
          <View style={s.nota}>
            <Text style={s.h2}>Dados para a nota fiscal</Text>
            {textos.notaTexto.trim() && (
              <Text style={{ color: COR.suave }}>
                {textos.notaTexto.trim()}
              </Text>
            )}
            <View style={s.campos}>
              <Campo
                nome="nome"
                rotulo="Nome completo"
                valor={c?.nome ?? ""}
                largo
              />
            </View>
            <View style={s.campos}>
              <Campo
                nome="cpf_cnpj"
                rotulo="CPF ou CNPJ"
                valor={c?.cpf_cnpj ? formatarCpfCnpj(c.cpf_cnpj) : ""}
              />
              <Campo
                nome="cep"
                rotulo="CEP"
                valor={c?.cep ? mascaraCep(c.cep) : ""}
              />
            </View>
            <View style={s.campos}>
              <Campo
                nome="endereco"
                rotulo="Endereço"
                valor={c?.endereco ?? ""}
                largo
              />
            </View>
          </View>

          <View style={s.acordo}>
            <Text style={s.h2}>De acordo</Text>
            {textos.acordoTexto.trim() && (
              <Text style={{ color: COR.suave }}>
                {textos.acordoTexto.trim()}
              </Text>
            )}
            <View style={s.assinaturas}>
              <Text style={s.assinatura}>Nome</Text>
              <Text style={s.assinatura}>Assinatura</Text>
              <Text style={s.assinatura}>Data</Text>
            </View>
          </View>
        </View>

        <View style={s.rodape} fixed>
          <Text>arteblocos e artefatos, proposta {p.numero}</Text>
          <Text
            render={({ pageNumber, totalPages }) =>
              `Página ${pageNumber} de ${totalPages}`
            }
          />
        </View>
      </Page>
    </Document>
  );
}

export async function gerarPdfProposta(
  p: PropostaDetalhe,
  empresa: EmpresaConfig,
  textos: PadroesProposta,
): Promise<Buffer> {
  const fotos = await Promise.all(
    p.itens.map((i) => (i.foto ? fotoParaPdf(i.foto) : Promise.resolve(null))),
  );
  return renderToBuffer(
    <PropostaPdf p={p} empresa={empresa} textos={textos} fotos={fotos} />,
  );
}
