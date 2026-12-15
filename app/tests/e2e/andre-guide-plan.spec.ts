import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { loginAs } from "./auth-helper";

test("André navega do fluxograma ao treinamento e guarda o planejamento", async ({
  page,
}, testInfo) => {
  await loginAs(page, "calculator");
  await page.getByRole("link", { name: "Como funciona", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Como funciona", exact: true }),
  ).toBeVisible();
  const links = page.locator("a[data-flow-step]");
  await expect(links).toHaveCount(12);
  await expect(links.first()).toHaveCSS("display", "flex");
  const anchors = await links.evaluateAll((elements) =>
    elements.map((element) => element.getAttribute("href")),
  );
  for (const anchor of anchors) {
    expect(anchor).toMatch(/^#[a-z-]+$/);
    await expect(page.locator(anchor!)).toHaveCount(1);
  }
  const calculation = links.filter({ hasText: "PJe-Calc" }).first();
  await test.step("Abrir o bloco do cálculo no fluxograma", async () => {
    await calculation.scrollIntoViewIfNeeded();
    await calculation.click();
    await expect(page).toHaveURL(/#andre-calculo$/);
    await expect(page.locator("#andre-calculo")).toBeInViewport();
    await expect(page.locator("#andre-calculo")).toContainText("PJe-Calc");
  });
  await test.step("Abrir o planejamento pelo menu", async () => {
    await page.getByRole("link", { name: "Planejamento", exact: true }).click();
  });
  await expect(
    page.getByRole("heading", { name: "Planejamento", exact: true }),
  ).toBeVisible();
  await expect(page.locator("article[data-task-key]")).toHaveCount(30);
  await expect(
    page.getByRole("region", { name: "A fazer", exact: true }).locator(".."),
  ).toHaveCSS("display", "grid");
  const briefing = page.locator('[data-task-key="brand-briefing"]');
  const status = briefing.getByRole("combobox");
  await briefing.locator("summary").click();
  await expect(briefing).toContainText("público principal");
  const original = await status.inputValue();
  try {
    await status.selectOption("doing");
    await expect(page.getByRole("status")).toContainText("movida para Fazendo");
    await expect(
      page
        .getByRole("region", { name: "Fazendo", exact: true })
        .locator('[data-task-key="brand-briefing"]'),
    ).toBeVisible();
    await page.reload();
    await expect(
      page.locator('[data-task-key="brand-briefing"]').getByRole("combobox"),
    ).toHaveValue("doing");
    const desktop = testInfo.project.name === "computador";
    if (desktop) {
      await page
        .getByRole("button", { name: "Descoberta e marca", exact: true })
        .click();
      const task = page.locator('[data-task-key="brand-names"]');
      await task.scrollIntoViewIfNeeded();
      const bounds = await task.boundingBox();
      const target = page
        .getByRole("region", { name: "Feito", exact: true })
        .getByRole("heading", { name: "Feito", exact: true });
      await expect(target).toBeInViewport();
      const destination = await target.boundingBox();
      expect(bounds).not.toBeNull();
      expect(destination).not.toBeNull();
      await page.mouse.move(bounds!.x + bounds!.width - 24, bounds!.y + 24);
      await page.mouse.down();
      await page.mouse.move(bounds!.x + bounds!.width - 30, bounds!.y + 30, {
        steps: 4,
      });
      await page.mouse.move(destination!.x + 20, destination!.y + 10, {
        steps: 12,
      });
      await page.mouse.up();
      await expect(page.getByRole("status")).toHaveText(
        "Criar sugestões de nomes: movida para Feito.",
      );
      await expect(task.getByRole("combobox")).toHaveValue("done");
      await task.getByRole("combobox").selectOption("todo");
      await expect(page.getByRole("status")).toContainText(
        "movida para A fazer",
      );
    }
    await page.getByRole("button", { name: "Lista", exact: true }).click();
    await page
      .getByRole("button", { name: "Descoberta e marca", exact: true })
      .click();
    await page.getByRole("button", { name: "Quadro", exact: true }).click();
    await page.screenshot({
      path: testInfo.outputPath("quadro.png"),
      fullPage: true,
    });
    await page.getByRole("button", { name: "Lista", exact: true }).click();
    await expect(page.locator("article[data-task-key]")).toHaveCount(4);
    await expect(
      page.getByRole("heading", { name: "Descoberta e marca", exact: true }),
    ).toBeVisible();
    const axe = await new AxeBuilder({ page }).include("#conteudo").analyze();
    expect(axe.violations).toEqual([]);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 2,
      ),
    ).toBe(true);
    await page.screenshot({
      path: testInfo.outputPath("planejamento.png"),
      fullPage: true,
    });
    await page
      .getByRole("link", { name: "Como funciona", exact: true })
      .click();
    await page.locator("#fluxograma").scrollIntoViewIfNeeded();
    const guideAxe = await new AxeBuilder({ page })
      .include("#conteudo")
      .analyze();
    expect(guideAxe.violations).toEqual([]);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 2,
      ),
    ).toBe(true);
    await page.screenshot({
      path: testInfo.outputPath("como-funciona.png"),
      fullPage: true,
    });
  } finally {
    await page.goto("/painel/planejamento");
    const restore = page
      .locator('[data-task-key="brand-briefing"]')
      .getByRole("combobox");
    if ((await restore.inputValue()) !== original) {
      await restore.selectOption(original);
      await expect(page.getByRole("status")).toContainText("movida para");
    }
  }
});

test("advogado, admin e anônimo não veem nem abrem as páginas do André", async ({
  page,
}) => {
  for (const path of ["/painel/como-funciona", "/painel/planejamento"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/entrar$/);
  }
  for (const role of ["client", "admin"] as const) {
    await loginAs(page, role);
    await expect(
      page.getByRole("link", { name: "Como funciona", exact: true }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: "Planejamento", exact: true }),
    ).toHaveCount(0);
    for (const path of ["/painel/como-funciona", "/painel/planejamento"]) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/acesso-negado$/);
    }
    await page.goto(role === "client" ? "/app" : "/painel");
    await page.getByRole("button", { name: "Sair", exact: true }).click();
    await expect(page).toHaveURL(/\/entrar$/);
  }
});
