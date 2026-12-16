#!/usr/bin/env bash
# M1.22: token lido somente em memória, conta de serviço exclusiva, saída mascarada pelo op run.
set +x
set -euo pipefail
TASK_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
if ! OP_SERVICE_ACCOUNT_TOKEN="$(security find-generic-password -a "$USER" -s op-sa-andre-calculos-agente -w 2>/dev/null)"; then
  echo "Conta de serviço do projeto indisponível nas Chaves do macOS." >&2
  exit 1
fi
export OP_SERVICE_ACCOUNT_TOKEN
TASK_VAULTS="$(op vault list --format=json 2>/dev/null | python3 -c 'import json,sys; print(",".join(sorted(v["name"] for v in json.load(sys.stdin))))')"
if [ "$TASK_VAULTS" != proj-andre-calculos ]; then
  echo "Acesso ao cofre não corresponde exclusivamente ao projeto. Comando cancelado." >&2
  exit 1
fi
case "${1:-}" in
  --inventario)
    # Apenas os nomes previstos. Nunca imprimir títulos livres, ids, campos ou credenciais.
    op item list --vault proj-andre-calculos --format=json 2>/dev/null |
      python3 -c '
import json, sys
try:
    items = json.load(sys.stdin)
    if not isinstance(items, list):
        raise ValueError()
    names = [i["title"] for i in items]
except (ValueError, TypeError, KeyError):
    sys.exit("Inventário do cofre indisponível.")
for name in ["App", "Supabase", "Resend", "WhatsApp", "Vercel", "Hub"]:
    count = names.count(name)
    print(name, "presente" if count == 1 else "ausente" if count == 0 else "ambíguo")
'
    ;;
  --hub)
    # A chave do Hub é exclusiva do cliente MCP. A aplicação não a recebe.
    shift
    if [ "$#" -eq 0 ]; then
      echo "Informe o comando do cliente do Hub." >&2
      exit 2
    fi
    cd "$TASK_ROOT"
    unset HUB_API_KEY
    export HUB_API_KEY='op://proj-andre-calculos/Hub/HUB_API_KEY'
    exec op run -- env -u OP_SERVICE_ACCOUNT_TOKEN "$@"
    ;;
  "")
    echo "Informe um comando, --inventario ou --hub com um comando." >&2
    exit 2
    ;;
  *)
    cd "$TASK_ROOT/app"
    unset HUB_API_KEY
    exec op run --env-file=.env.tpl -- env -u OP_SERVICE_ACCOUNT_TOKEN "$@"
    ;;
esac
