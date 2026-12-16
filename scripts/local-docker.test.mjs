import { test } from "node:test";
import assert from "node:assert/strict";
import { homedir } from "node:os";
import { checkColimaPorts } from "../app/scripts/local-docker.mjs";

const ownSocket = `n${homedir()}/.colima/_lima/colima-andre-calculos/ssh.sock.exemplo`;
test("aceita portas livres apenas para iniciar o ambiente", () => {
  checkColimaPorts(true, () => []);
  assert.throws(() => checkColimaPorts(false, () => []), /54321/);
});
test("exige que a API, o banco e o Mailpit pertençam ao perfil do André", () => {
  const ports = [];
  checkColimaPorts(false, ([flag]) => {
    if (flag === "-a") return [ownSocket];
    ports.push(flag);
    return ["42"];
  });
  assert.deepEqual(ports, ["-iTCP:54321", "-iTCP:54322", "-iTCP:54324"]);
});
test("não confunde outro perfil, múltiplos processos ou Mailpit externo com o projeto", () => {
  for (const allowFree of [true, false]) {
    assert.throws(
      () =>
        checkColimaPorts(allowFree, ([flag]) =>
          flag === "-a"
            ? [ownSocket.replace("calculos/", "calculos-outro/")]
            : ["42"],
        ),
      /54321/,
    );
    assert.throws(
      () => checkColimaPorts(allowFree, () => ["42", "43"]),
      /54321/,
    );
    assert.throws(
      () =>
        checkColimaPorts(allowFree, ([flag, , , pid]) =>
          flag === "-a"
            ? pid === "42"
              ? [ownSocket]
              : []
            : [flag.endsWith("54324") ? "43" : "42"],
        ),
      /54324/,
    );
  }
});
