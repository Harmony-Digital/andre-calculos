import type { NextApiRequest, NextApiResponse } from "next";
import { pipeline } from "node:stream/promises";
import { Readable } from "node:stream";
import type { ReadableStream as NodeReadableStream } from "node:stream/web";
import { z } from "zod";
import {
  createServerClient,
  parseCookieHeader,
  serializeCookieHeader,
} from "@supabase/ssr";
import type { Database } from "@/lib/supabase/database.types";
import { authorizeFile } from "@/modules/files/file-grant";
import { createSystemClient } from "@/lib/supabase/admin-node";
import { supabaseConfig } from "@/lib/supabase/config";
import { parseByteRange } from "@/modules/files/byte-range";

// O visualizador usa Content-Length no HEAD e no GET para pedir intervalos.
// O App Router filtra esse cabeçalho. A API Node define o tamanho validado
// a partir dos metadados autorizados, sem repassar cabeçalhos do Storage.
export const config = {
  api: { bodyParser: false, responseLimit: false },
  maxDuration: 300,
};

async function authorizedPdf(req: NextApiRequest, res: NextApiResponse) {
  const id = req.query.id;
  const config = supabaseConfig();
  if (!config || typeof id !== "string" || !z.uuid().safeParse(id).success)
    return null;
  const jar = new Map(
    parseCookieHeader(req.headers.cookie ?? "").map(({ name, value }) => [
      name,
      value,
    ]),
  );
  const db = createServerClient<Database>(config.url, config.key, {
    cookieOptions: {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    },
    cookies: {
      getAll: () => Array.from(jar, ([name, value]) => ({ name, value })),
      setAll: (values) => {
        for (const { name, value } of values) jar.set(name, value);
        res.setHeader(
          "Set-Cookie",
          values.map(({ name, value, options }) =>
            serializeCookieHeader(name, value, options),
          ),
        );
      },
    },
  });
  const {
    data: { user },
    error,
  } = await db.auth.getUser();
  if (error || !user) return null;
  const profile = await db
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  if (
    profile.error ||
    !profile.data ||
    !["client", "calculator"].includes(profile.data.role)
  )
    return null;
  return authorizeFile(db, id, "file_view");
}

export default async function content(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("X-Content-Type-Options", "nosniff");
  const method = req.method;
  if (method !== "GET" && method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    return res.status(405).end();
  }
  const file = await authorizedPdf(req, res).catch(() => null);
  if (!file) return res.status(404).end();
  let range;
  try {
    range = parseByteRange(req.headers.range ?? null, file.size_bytes);
  } catch {
    res.setHeader("Content-Range", "bytes */" + file.size_bytes);
    return res.status(416).end();
  }
  const controller = new AbortController();
  res.once("close", () => controller.abort());
  try {
    const signed = await createSystemClient()
      .storage.from("processos")
      .createSignedUrl(file.path, 120);
    if (signed.error || !signed.data) throw new Error();
    const url = new URL(signed.data.signedUrl),
      origin = new URL(supabaseConfig()!.url).origin;
    if (
      url.origin !== origin ||
      !url.pathname.startsWith("/storage/v1/object/sign/processos/")
    )
      throw new Error();
    const upstream = await fetch(url, {
      method,
      cache: "no-store",
      redirect: "error",
      signal: controller.signal,
      headers: {
        "Accept-Encoding": "identity",
        ...(range ? { Range: range.header } : {}),
      },
    });
    const length = range ? range.end - range.start + 1 : file.size_bytes;
    const contentRange = range
      ? `bytes ${range.start}-${range.end}/${file.size_bytes}`
      : null;
    if (
      (upstream.headers.has("content-encoding") &&
        upstream.headers.get("content-encoding") !== "identity") ||
      upstream.status !== (range ? 206 : 200) ||
      Number(upstream.headers.get("content-length")) !== length ||
      (range && upstream.headers.get("content-range") !== contentRange)
    ) {
      await upstream.body?.cancel();
      throw new Error();
    }
    if (method === "GET" && !upstream.body) throw new Error();
    res.status(upstream.status);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", "inline");
    res.setHeader("Accept-Ranges", "bytes");
    res.setHeader("Content-Length", String(length));
    if (contentRange) res.setHeader("Content-Range", contentRange);
    if (method === "HEAD") return res.end();
    await pipeline(
      Readable.fromWeb(upstream.body as NodeReadableStream<Uint8Array>),
      res,
      {
        signal: controller.signal,
      },
    );
  } catch {
    if (res.destroyed || res.writableEnded) return;
    if (res.headersSent) {
      res.destroy();
      return;
    }
    res.removeHeader("Content-Length");
    res.removeHeader("Content-Range");
    res.status(503).end();
  }
}
