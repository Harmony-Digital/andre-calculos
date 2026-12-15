import { authorize } from "@/modules/auth/session";
import { localRequest, transaction } from "@/modules/review/local";
import {
  people,
  fileLabels,
  canRead,
  type Kind,
} from "@/modules/review/workflow";
import { sampleFile } from "@/modules/review/example-file";
const denied = () =>
  new Response(null, {
    status: 404,
    headers: { "Cache-Control": "private, no-store" },
  });
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string; kind: string }> },
) {
  try {
    if (!(await localRequest())) return denied();
    const { user } = await authorize(["client", "calculator"]);
    const actor = Object.values(people).find((p) => p.id === user.id);
    const { id, kind } = await params;
    if (!actor || !Object.hasOwn(fileLabels, kind)) return denied();
    const key = kind as Kind;
    const preview = new URL(request.url).searchParams.get("ver") === "1";
    const found = transaction((book, db) => {
      const order = book.orders.find((o) => o.id === id);
      if (!order || !canRead(order, key, actor)) return null;
      const file = order.files[key]!;
      const stored =
        file === "example"
          ? null
          : db
              .prepare("select mime,bytes from attachments where id=?")
              .get(file);
      if (stored === undefined) return null;
      book.audit.unshift({
        at: new Date().toISOString(),
        name: actor.name,
        id,
        kind: key,
        mode: preview ? "Prévia" : "Download",
      });
      return { order, stored };
    });
    if (!found) return denied();
    const file = found.stored ?? (await sampleFile(key, found.order));
    const mime = String(file.mime);
    const ext =
      mime === "application/pdf"
        ? "pdf"
        : mime === "image/jpeg"
          ? "jpg"
          : mime === "image/png"
            ? "png"
            : "pjc";
    const mode = preview && ext !== "pjc" ? "inline" : "attachment";
    return new Response(new Uint8Array(file.bytes as Uint8Array), {
      headers: {
        "Content-Type": mime,
        "Content-Disposition":
          mode + '; filename="' + id + "-" + key + "." + ext + '"',
        "Cache-Control": "no-store, private",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy":
          "sandbox; default-src 'none'; frame-ancestors 'none'",
        "Referrer-Policy": "no-referrer",
      },
    });
  } catch {
    return denied();
  }
}
