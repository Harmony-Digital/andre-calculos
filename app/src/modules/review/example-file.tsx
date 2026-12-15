import "server-only";
import { Document, Page, Text, renderToBuffer } from "@react-pdf/renderer";
import { fileLabels, type Kind, type Entry } from "./workflow";
import { formatMoney } from "@/lib/utils";
import { pretty } from "./planner";
export async function sampleFile(kind: Kind, order: Entry) {
  if (kind === "pjc")
    return {
      mime: "application/octet-stream",
      bytes: Buffer.from(
        "ARQUIVO FICTÍCIO · " +
          order.id +
          " · exemplo sem dados para importação.",
      ),
    };
  const pdf = await renderToBuffer(
    <Document title={"Exemplo · " + fileLabels[kind]}>
      <Page
        size="A4"
        style={{ padding: 54, color: "#223f39", fontSize: 12, lineHeight: 1.6 }}
      >
        <Text style={{ fontSize: 10, letterSpacing: 1.3 }}>
          PORTAL DE CÁLCULOS / EXEMPLO FICTÍCIO
        </Text>
        <Text style={{ fontSize: 26, marginTop: 62, marginBottom: 16 }}>
          {fileLabels[kind]}
        </Text>
        <Text>
          {order.id} · {kind === "receipt" ? order.name : order.request.number}
        </Text>
        <Text>
          {kind === "receipt"
            ? "Sinal simulado de " + formatMoney(order.line.deposit)
            : "Entrega prevista para " + pretty(order.line.day)}
        </Text>
        <Text style={{ marginTop: 32 }}>
          Material fictício para testar o fluxo de documentos. Sem validade
          financeira, processual ou contábil.
        </Text>
        <Text style={{ marginTop: 70 }}>
          André Costa · Contador fictício · CRC DEMO-000000/O
        </Text>
      </Page>
    </Document>,
  );
  return { bytes: pdf, mime: "application/pdf" };
}
