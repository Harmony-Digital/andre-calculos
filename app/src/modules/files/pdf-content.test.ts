import { Writable } from "node:stream";
import type { NextApiRequest, NextApiResponse } from "next";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  rpc: vi.fn(),
  request: vi.fn(),
  sign: vi.fn(),
  profile: vi.fn(),
}));
// A rota pages/api deve carregar no Node sem a condição react-server.
// Não simular o marcador server-only neste teste.
vi.mock("@/lib/supabase/config", () => ({
  supabaseConfig: () => ({ url: "https://storage.invalid", key: "fixture" }),
}));
vi.mock("@/lib/supabase/admin-node", async (importOriginal) => {
  await importOriginal();
  return {
    createSystemClient: () => ({
      storage: { from: () => ({ createSignedUrl: mocks.sign }) },
    }),
  };
});
vi.mock("@supabase/ssr", () => ({
  parseCookieHeader: () => [],
  createServerClient: () => ({
    auth: { getUser: async () => ({ data: { user: { id: "ficticio" } } }) },
    from: () => ({ select: () => ({ eq: () => ({ single: mocks.profile }) }) }),
    rpc: mocks.rpc,
  }),
}));
import content from "@/pages/api/files/[id]/content";
const id = "a0000000-0000-4000-8000-000000000201";
const pdf = Buffer.alloc(2709, 1);
beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal("fetch", mocks.request);
  mocks.sign.mockResolvedValue({
    data: {
      signedUrl:
        "https://storage.invalid/storage/v1/object/sign/processos/exemplo.pdf",
    },
  });
  mocks.profile.mockResolvedValue({ data: { role: "client" } });
  mocks.rpc.mockResolvedValue({
    data: {
      id,
      path: "exemplo.pdf",
      name: "exemplo.pdf",
      mime: "application/pdf",
      size_bytes: pdf.length,
      upload_status: "uploaded",
    },
  });
});
afterEach(() => vi.unstubAllGlobals());
async function read(method: string, range?: string) {
  const chunks: Buffer[] = [];
  const headers = new Headers();
  const res = Object.assign(
    new Writable({
      write(chunk, _, done) {
        chunks.push(Buffer.from(chunk));
        done();
      },
    }),
    {
      statusCode: 0,
      setHeader: headers.set.bind(headers),
      removeHeader: headers.delete.bind(headers),
      status(code: number) {
        this.statusCode = code;
        return this;
      },
    },
  );
  await content(
    { method, headers: { range }, query: { id } } as unknown as NextApiRequest,
    res as unknown as NextApiResponse,
  );
  return { status: res.statusCode, headers, body: Buffer.concat(chunks) };
}
it("informa 2709 bytes sem corpo em HEAD e entrega só a faixa validada", async () => {
  mocks.request.mockResolvedValueOnce(
    new Response(null, { headers: { "content-length": "2709" } }),
  );
  const head = await read("HEAD");
  expect(head.status).toBe(200);
  expect(head.headers.get("content-length")).toBe("2709");
  expect(head.body).toHaveLength(0);
  mocks.request.mockResolvedValueOnce(
    new Response(pdf.subarray(0, 64), {
      status: 206,
      headers: { "content-length": "64", "content-range": "bytes 0-63/2709" },
    }),
  );
  const part = await read("GET", "bytes=0-63");
  expect(part.status).toBe(206);
  expect(part.headers.get("content-length")).toBe("64");
  expect(part.headers.get("content-range")).toBe("bytes 0-63/2709");
  expect(part.body).toEqual(pdf.subarray(0, 64));
  mocks.request.mockResolvedValueOnce(
    new Response(pdf, { headers: { "content-length": "2709" } }),
  );
  const full = await read("GET");
  expect(full.body).toEqual(pdf);
  expect(mocks.rpc).toHaveBeenCalledTimes(3);
});
it("não encaminha comprimento sem validação, conteúdo codificado nem URL assinada", async () => {
  for (const headers of [
    new Headers(),
    new Headers({ "content-length": "2" }),
    new Headers({ "content-length": "2709", "content-encoding": "gzip" }),
  ]) {
    mocks.request.mockResolvedValueOnce(new Response(null, { headers }));
    const result = await read("HEAD");
    expect(result.status).toBe(503);
    expect(result.headers.get("content-length")).toBeNull();
    expect(result.headers.get("location")).toBeNull();
  }
});
it("nega dados de usuários sem autorização antes de solicitar o arquivo", async () => {
  mocks.profile.mockResolvedValueOnce({ data: { role: "admin" } });
  expect((await read("GET")).status).toBe(404);
  mocks.rpc.mockResolvedValueOnce({ data: null, error: { code: "denied" } });
  expect((await read("HEAD")).status).toBe(404);
  expect((await read("GET", "bytes=0-1,4-5")).status).toBe(416);
  expect(mocks.sign).not.toHaveBeenCalled();
  expect(mocks.request).not.toHaveBeenCalled();
});
