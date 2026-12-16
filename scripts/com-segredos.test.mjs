import assert from "node:assert/strict";
import { test } from "node:test";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

// Os binários temporários recebem apenas dados de teste. Não acessam contas.
function run(t, args, vaults = ["proj-andre-calculos"]) {
  const bin = mkdtempSync(join(tmpdir(), "andre-teste-"));
  t.after(() => rmSync(bin, { recursive: true, force: true }));
  const command = (name, script) =>
    writeFileSync(join(bin, name), "#!/bin/sh\nset -eu\n" + script + "\n", {
      mode: 0o700,
    });
  command("security", "printf ficticio");
  command(
    "op",
    `
    case "$1" in
      vault) printf '%s' "$VAULTS";;
      item) printf '%s' '[{"title":"Supabase"},{"title":"Hub"},{"title":"Hub"},{"title":"não-revelar"}]';;
      run)
        test "$OP_SERVICE_ACCOUNT_TOKEN" = ficticio
        shift
        case "$1" in
          --env-file=.env.tpl) test -f .env.tpl && test -z "\${HUB_API_KEY:-}" || exit 1; shift;;
          --) test "$HUB_API_KEY" = 'op://proj-andre-calculos/Hub/HUB_API_KEY';;
          *) exit 1;;
        esac
        test "$1" = --
        shift
        exec "$@";;
      *) exit 1;;
    esac
  `,
  );
  return spawnSync(
    "bash",
    [fileURLToPath(new URL("./com-segredos.sh", import.meta.url)), ...args],
    {
      encoding: "utf8",
      env: {
        PATH: bin + ":" + process.env.PATH,
        USER: "teste",
        HUB_API_KEY: "referencia-alheia",
        VAULTS: JSON.stringify(vaults.map((name) => ({ name }))),
      },
    },
  );
}
test("o inventário mostra só itens previstos e sinaliza ambiguidades", (t) => {
  const res = run(t, ["--inventario"]);
  assert.equal(res.status, 0);
  assert.match(res.stdout, /Supabase presente/);
  assert.match(res.stdout, /Hub ambíguo/);
  assert.match(res.stdout, /Resend ausente/);
  assert.doesNotMatch(
    res.stdout + res.stderr,
    /não-revelar|ficticio|referencia-alheia/,
  );
});
test("recusa conta com acesso a mais de um cofre e comando do Hub vazio", (t) => {
  assert.equal(
    run(t, ["--inventario"], ["proj-andre-calculos", "outro"]).status,
    1,
  );
  assert.equal(run(t, ["--hub"]).status, 2);
});
test("isola o Hub da aplicação e não repassa a conta de serviço", (t) => {
  const app = run(t, [
    "sh",
    "-c",
    'test -z "${OP_SERVICE_ACCOUNT_TOKEN:-}" && test -z "${HUB_API_KEY:-}"',
  ]);
  const hub = run(t, [
    "--hub",
    "sh",
    "-c",
    'test -z "${OP_SERVICE_ACCOUNT_TOKEN:-}" && test -n "${HUB_API_KEY:-}"',
  ]);
  for (const r of [app, hub]) {
    assert.equal(r.status, 0);
    assert.equal(r.stdout + r.stderr, "");
  }
});
