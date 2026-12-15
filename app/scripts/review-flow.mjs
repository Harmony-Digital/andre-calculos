import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
const host = "http://127.0.0.1:3000";
const dir = "../.data/ajustes-andre-01/preview";
mkdirSync(dir, { recursive: true });
if (process.env.ANDRE_REVIEW_TEST !== "1")
  throw Error("Use o servidor local de teste com ANDRE_REVIEW_TEST=1.");
const browser = await chromium.launch();
const errors = [];
async function login(person, width) {
  const page = await browser.newPage({ viewport: { width, height: 920 } });
  page.setDefaultTimeout(12500);
  page.on("pageerror", (error) => errors.push(error.message.slice(0, 150)));
  await page.goto(host + "/entrar");
  if (person === "Sofia") await page.locator("summary").first().click();
  await page.getByRole("button", { name: "Entrar como " + person }).click();
  await page.waitForURL(host + (person === "André" ? "/painel" : "/app"), {
    timeout: 36000,
  });
  await page.locator(".rv h1").waitFor();
  return page;
}
async function snapshot(page, name) {
  await page.evaluate(() => document.fonts.ready);
  const width = await page.evaluate(
    () => document.documentElement.scrollWidth - innerWidth,
  );
  assert(width <= 1, "largura excedida " + name + " " + width);
  await page.screenshot({ path: dir + "/" + name + ".png", fullPage: true });
  console.log("OK", name);
}
async function url(page, path) {
  await page.goto(host + path, { timeout: 40000 });
  await page.locator(".rv h1").waitFor();
}
async function button(page, name) {
  await page.getByRole("button", { name, exact: true }).click();
}
async function file(page, id, key, status, view = "") {
  const res = await page.request.get(
    host + "/api/validacao/arquivos/" + id + "/" + key + view,
    { timeout: 36000 },
  );
  assert.equal(res.status(), status, "arquivo " + key);
  if (status === 200 && key !== "pjc")
    assert.equal((await res.body()).subarray(0, 4).toString(), "%PDF");
}
let lawyer, andre;
try {
  lawyer = await login("advogado", 1440);
  await snapshot(lawyer, "advogado");
  andre = await login("André", 375);
  await snapshot(andre, "andre-celular");
  await andre.setViewportSize({ width: 1440, height: 960 });
  await snapshot(andre, "andre");
  await url(lawyer, "/app/novo-pedido");
  await snapshot(lawyer, "simulador");
  await button(lawyer, "Adicionar processo");
  await lawyer.locator(".rv-batch-row").nth(1).waitFor();
  await button(lawyer, "Editar processo 1");
  await button(lawyer, "Remover processo 2");
  await button(lawyer, "Solicitar proposta");
  await lawyer.waitForURL(/app\/processos\/MAR-/, { timeout: 30000 });
  const id = lawyer.url().split("/").pop();
  console.log("Proposta", id);
  await lawyer.locator('input[name="agree"]').check();
  await button(lawyer, "Aceitar proposta");
  if (await lawyer.getByText("A agenda mudou.", { exact: false }).isVisible()) {
    await lawyer.locator('input[name="agree"]').check();
    await button(lawyer, "Aceitar proposta");
  }
  await lawyer.locator('input[name="file-sample"]').first().waitFor();
  await snapshot(lawyer, "pedido");
  await file(lawyer, id, "calculation", 404);
  await lawyer
    .locator('input[name="file"]')
    .first()
    .setInputFiles({
      name: "teste.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4\n% ficticio\n%%EOF"),
    });
  await button(lawyer, "Enviar documentos");
  await lawyer.getByLabel("Baixar Processo", { exact: true }).waitFor();
  await lawyer.locator('input[name="file-sample"]').check();
  await button(lawyer, "Enviar comprovante");
  await lawyer
    .getByText("Comprovante enviado. Aguarde", { exact: false })
    .waitFor();
  await url(andre, "/painel/processos/" + id);
  await file(andre, id, "document", 404);
  await file(andre, id, "receipt", 200, "?ver=1");
  await file(lawyer, id, "opinion", 404, "?ver=1");
  await button(andre, "Confirmar sinal recebido");
  await andre.getByText("Iniciar análise", { exact: true }).waitFor();
  await file(andre, id, "document", 200);
  await file(lawyer, id, "calculation", 404);
  await button(andre, "Iniciar análise");
  await button(andre, "Iniciar cálculo");
  await button(andre, "Enviar para revisão");
  await andre.locator("[name=reviewed]").check();
  await button(andre, "Confirmar entrega");
  await andre.getByText("Entrega revisada em", { exact: false }).waitFor();
  await lawyer.reload();
  await lawyer.getByText("Solicitar retorno", { exact: true }).waitFor();
  for (const k of ["calculation", "opinion", "pjc"])
    await file(lawyer, id, k, 200);
  const other = await login("Sofia", 375);
  await file(other, id, "calculation", 404);
  assert.equal(
    (await other.goto(host + "/app/processos/" + id)).status() === 404 ||
      (await other.locator(".rv-heading").count()) === 0,
    true,
  );
  console.log("OK Pix, confirmação, revisão, entrega e isolamento");
  await lawyer.setViewportSize({ width: 375, height: 890 });
  await snapshot(lawyer, "entrega-celular");
  await lawyer.getByText("Solicitar retorno", { exact: true }).click();
  await lawyer.locator(".rv-batch").waitFor();
  await snapshot(lawyer, "retorno");
  await lawyer.locator('input[name="prior0-sample"]').check();
  await button(lawyer, "Solicitar proposta");
  await lawyer.waitForURL(/app\/processos\/MAR-/);
  await lawyer.getByText("Retorno incluído", { exact: true }).first().waitFor();
  await lawyer.locator('input[name="agree"]').check();
  await button(lawyer, "Aceitar proposta");
  await lawyer.locator('input[name="file-sample"]').check();
  await button(lawyer, "Enviar documentos");
  await lawyer.getByText("Na fila", { exact: true }).first().waitFor();
  await url(lawyer, "/app");
  await snapshot(lawyer, "advogado-celular");
  await url(andre, "/painel/acessos");
  await snapshot(andre, "acessos");
  await url(andre, "/painel/configuracoes");
  await snapshot(andre, "configuracoes");
  await andre.goto(host + "/painel/como-funciona");
  await andre
    .getByRole("heading", { name: "Como funciona", exact: true })
    .waitFor();
  await lawyer.goto(host + "/painel/como-funciona");
  await lawyer.waitForURL(/acesso-negado/);
  assert.deepEqual(errors, []);
  console.log("OK retorno, guia e perfis");
} finally {
  await browser.close();
}
