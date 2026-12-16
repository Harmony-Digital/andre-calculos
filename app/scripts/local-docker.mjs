import { spawnSync } from "node:child_process";
import { homedir } from "node:os";

export function projectDockerEnvironment() {
  const env = { ...process.env };
  if (process.platform === "darwin") {
    // DOCKER_CONTEXT teria preferência sobre o socket exclusivo.
    delete env.DOCKER_CONTEXT;
    env.DOCKER_HOST = `unix://${homedir()}/.colima/andre-calculos/docker.sock`;
  } else {
    env.DOCKER_HOST = "unix:///var/run/docker.sock";
  }
  return env;
}

function inspect(args) {
  const result = spawnSync("/usr/sbin/lsof", ["-nP", ...args], {
    encoding: "utf8",
    timeout: 5000,
  });
  if (result.error || result.stderr || ![0, 1].includes(result.status)) {
    throw new Error("Não foi possível confirmar o destino das portas locais.");
  }
  return result.stdout.trim().split("\n").filter(Boolean);
}

export function checkColimaPorts(allowFree, query = inspect) {
  const socket = `n${homedir()}/.colima/_lima/colima-andre-calculos/ssh.sock`;
  for (const port of [54321, 54322, 54324]) {
    const owners = query([`-iTCP:${port}`, "-sTCP:LISTEN", "-t"]);
    if (owners.length === 0 && allowFree) continue;
    if (
      owners.length !== 1 ||
      !/^\d+$/.test(owners[0]) ||
      !query(["-a", "-U", "-p", owners[0], "-Fn"]).some(
        (path) => path === socket || path.startsWith(socket + "."),
      )
    ) {
      throw new Error(
        `Porta ${port} sem vínculo confirmado com o Colima andre-calculos. Nenhum serviço foi encerrado.`,
      );
    }
  }
}
