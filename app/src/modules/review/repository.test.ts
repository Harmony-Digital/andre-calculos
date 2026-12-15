import { beforeEach, afterEach, expect, it, vi } from "vitest";
import { people, seed } from "./workflow";
import {
  readAttachment,
  readBook,
  reviewSession,
  updateBook,
} from "./repository";
const mock = vi.hoisted(() => ({
  auth: vi.fn(),
  rpc: vi.fn(),
  headers: vi.fn(),
  upload: vi.fn(),
  remove: vi.fn(),
  signed: vi.fn(),
  bucket: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: mock.headers }));
vi.mock("@/modules/auth/session", () => ({ authorize: mock.auth }));
vi.mock("@/lib/supabase/admin", () => ({
  createSystemClient: () => ({ rpc: mock.rpc, storage: { from: mock.bucket } }),
}));
const base = "https://project-rucji.vercel.app";
const id = "6d07e560-0010-4000-8000-000000000001";
const identity = {
  user: { id, email: "advogada@validacao.invalid" },
  profile: { role: "client", id },
};
const session = { local: false, id, person: people.lawyer };
const content = () =>
  seed({ today: "2026-12-15", hour: 9 }, "2026-12-15T12:00:00Z");
const file = {
  mime: "application/pdf",
  bytes: Uint8Array.of(37, 80, 68, 70, 45),
};
beforeEach(() => {
  vi.resetAllMocks();
  for (const [key, val] of Object.entries({
    VERCEL: "1",
    VERCEL_ENV: "production",
    ANDRE_VALIDATION_MODE: "1",
    VERCEL_PROJECT_ID: "prj_tdmzmC6utVU2fHPz0iVhroMD8NtI",
    APP_BASE_URL: base,
    NEXT_PUBLIC_SUPABASE_URL: "https://qtofwbxujshroaafxowr.supabase.co",
  }))
    vi.stubEnv(key, val);
  mock.headers.mockResolvedValue(
    new Headers({ origin: base, host: new URL(base).host }),
  );
  mock.auth.mockResolvedValue(identity);
  mock.bucket.mockReturnValue({
    upload: mock.upload,
    remove: mock.remove,
    createSignedUrl: mock.signed,
  });
  mock.upload.mockResolvedValue({ error: null });
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
it("usa o perfil verificado da sessão e recusa destino, papel ou identidade divergentes", async () => {
  expect(await reviewSession(["client"], true)).toEqual(session);
  mock.auth
    .mockResolvedValueOnce({ ...identity, profile: { id, role: "calculator" } })
    .mockResolvedValueOnce({
      ...identity,
      user: { id, email: "fora@validacao.invalid" },
    })
    .mockResolvedValueOnce({
      ...identity,
      profile: { id: "outro", role: "client" },
    });
  for (let i = 0; i < 3; i++)
    await expect(reviewSession(["client"])).rejects.toThrow("Acesso");
  mock.headers.mockResolvedValueOnce(
    new Headers({ host: new URL(base).host, origin: "https://outro.invalid" }),
  );
  await expect(reviewSession(["client"], true)).rejects.toThrow("indisponível");
  vi.stubEnv("VERCEL_PROJECT_ID", "outro");
  await expect(reviewSession(["client"])).rejects.toThrow("indisponível");
  expect(mock.rpc).not.toHaveBeenCalled();
});
it("se outra sessão chegou primeiro, relê a versão persistida sem sobrescrever", async () => {
  const book = content();
  book.settings.version = 5;
  mock.rpc
    .mockResolvedValueOnce({ data: { revision: 0, content: null } })
    .mockResolvedValueOnce({ data: 0 })
    .mockResolvedValueOnce({ data: { revision: 2, content: book } });
  expect(await readBook(session, (b) => b.settings.version)).toBe(5);
  expect(mock.rpc).toHaveBeenCalledTimes(3);
  expect(mock.rpc).toHaveBeenNthCalledWith(
    2,
    "save_portal_review",
    expect.objectContaining({
      actor: id,
      expected_revision: 0,
      event_name: "seed",
    }),
  );
});
it("recusa um estado inválido sem substituir dados por exemplos", async () => {
  mock.rpc.mockResolvedValue({ data: { revision: 7, content: null } });
  await expect(readBook(session, (b) => b.orders)).rejects.toThrow(
    "demonstração",
  );
  expect(mock.rpc).toHaveBeenCalledTimes(1);
});
it("só grava anexos depois das validações e remove os próprios arquivos se houver conflito", async () => {
  mock.rpc
    .mockResolvedValueOnce({ data: { revision: 1, content: content() } })
    .mockResolvedValueOnce({ data: 0 });
  await expect(
    updateBook(session, "order", (book, store) => {
      book.orders[0].files.document = store(file);
    }),
  ).rejects.toThrow("outra sessão");
  expect(mock.bucket).toHaveBeenCalledWith("andre-validacao-dezembro");
  const key = mock.upload.mock.calls[0][0];
  expect(key).toMatch(/^anexos\/[a-f0-9-]{36}$/);
  expect(mock.remove).toHaveBeenCalledWith([key]);
  expect(mock.rpc).toHaveBeenLastCalledWith(
    "save_portal_review",
    expect.objectContaining({
      actor: id,
      expected_revision: 1,
      event_name: "order",
    }),
  );
});
it("uma leitura negada não assina nem grava acesso bem-sucedido", async () => {
  mock.rpc.mockResolvedValue({ data: { revision: 2, content: content() } });
  await expect(updateBook(session, "file", () => null)).resolves.toBeNull();
  await expect(readAttachment(session, "../outro")).rejects.toThrow();
  expect(mock.signed).not.toHaveBeenCalled();
  expect(mock.rpc).toHaveBeenCalledTimes(1);
});
it("usa uma URL curta só no servidor e devolve os bytes do arquivo", async () => {
  const sample = "https://anexo.invalid/arquivo";
  mock.signed.mockResolvedValue({ data: { signedUrl: sample }, error: null });
  const request = vi.fn().mockResolvedValue(
    new Response(new Uint8Array(file.bytes), {
      headers: { "Content-Type": "application/pdf" },
    }),
  );
  vi.stubGlobal("fetch", request);
  expect(await readAttachment(session, id)).toEqual(file);
  expect(mock.signed).toHaveBeenCalledWith("anexos/" + id, 45);
  expect(request).toHaveBeenCalledWith(sample, {
    cache: "no-store",
    redirect: "error",
  });
});
