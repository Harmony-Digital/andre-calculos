import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";
const revision = vi.hoisted(() => ({ packagedRevision: "" }));
vi.mock("@/lib/deployment-revision", () => revision);
afterEach(() => {
  vi.unstubAllEnvs();
  revision.packagedRevision = "";
});
describe("saúde da aplicação", () => {
  it("responde com versão e identificação local", async () => {
    vi.stubEnv("VERCEL", undefined);
    vi.stubEnv("VERCEL_GIT_COMMIT_SHA", undefined);
    vi.stubEnv("VERCEL_REGION", undefined);
    expect(GET().status).toBe(200);
    expect(await GET().json()).toEqual({
      status: "ok",
      version: "0.1.0",
      sha: "local",
      region: "local",
    });
  });
  it("identifica a revisão e a região implantadas", async () => {
    vi.stubEnv("VERCEL_GIT_COMMIT_SHA", "a".repeat(40));
    vi.stubEnv("VERCEL_REGION", "gru1");
    expect(await GET().json()).toMatchObject({
      sha: "a".repeat(40),
      region: "gru1",
    });
  });
  it("identifica a fonte do pacote quando o deploy por MCP não recebeu SHA do Git", async () => {
    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("VERCEL_GIT_COMMIT_SHA", "");
    revision.packagedRevision = "b".repeat(40);
    const response = GET();
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect((await response.json()).sha).toBe(revision.packagedRevision);
  });
  it("não expõe valores inválidos nem identifica como local uma versão hospedada sem SHA", async () => {
    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("VERCEL_REGION", "");
    vi.stubEnv("VERCEL_GIT_COMMIT_SHA", "entrada-inválida");
    expect(await GET().json()).toMatchObject({
      sha: "unavailable",
      region: "unavailable",
    });
  });
});
