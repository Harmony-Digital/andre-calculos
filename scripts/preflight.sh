#!/usr/bin/env bash
# Preflight de contas (AGENTS.md §7). Roda no início de toda sessão do Claude Code
# pelo hook SessionStart do .claude/settings.json e pode ser rodado à mão:
#   bash scripts/preflight.sh
# Confere GitHub, repositório e 1Password pela linha de comando e lembra o agente
# de conferir os MCPs do Supabase e da Vercel antes do primeiro uso.
# Não imprime nenhum segredo e sempre termina com sucesso (só informa).

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
linhas=()
alertas=0
ok()   { linhas+=("- OK: $1"); }
erro() { linhas+=("- PROBLEMA: $1"); alertas=$((alertas + 1)); }
info() { linhas+=("- $1"); }

# Em uma cópia nova, o modelo identifica os destinos públicos. Não trocar
# silenciosamente o projeto, o cofre ou a conta por valores locais divergentes.
modelo="$DIR/scripts/contas-esperadas.example"
local_config="$DIR/scripts/contas-esperadas.env"
if ! source "$modelo"; then
  printf '%s\n' '{"systemMessage":"PROBLEMA: modelo de contas indisponível. Interrompa as escritas externas."}'
  exit 0
fi
if [ -f "$local_config" ]; then
  # Tratar a cópia local como dados. Nunca executar, exibir ou exportar seus campos.
  if ! python3 - "$modelo" "$local_config" <<'PYTHON'
import re, sys
def identifiers(path):
    data = {}
    with open(path, encoding="utf-8") as f:
        for line in f:
            if not line.strip() or line.lstrip().startswith("#"):
                continue
            m = re.fullmatch(r'([A-Z][A-Z0-9_]*)="([^"]*)"\s*(?:#.*)?', line.strip())
            if not m or m[1] in data:
                sys.exit(1)
            data[m[1]] = m[2]
    return data
expected, local = map(identifiers, sys.argv[1:])
sys.exit(any(value and local.get(key) != value for key, value in expected.items()))
PYTHON
  then
    erro "Contas locais divergentes ou incompletas. Confira scripts/contas-esperadas.env com o modelo e AGENTS.md §7"
  fi
else
  info "Usando os destinos do modelo versionado. Prepare scripts/contas-esperadas.env conforme AGENTS.md §7"
fi

# GitHub: a conta ativa do gh pode ser outra; este projeto usa sempre a do Fábio
if TOKEN_GH="$(gh auth token --user "$GITHUB_USUARIO" 2>/dev/null)"; then
  LOGIN="$(GH_TOKEN="$TOKEN_GH" gh api user --jq .login 2>/dev/null)"
  if [ "$LOGIN" = "$GITHUB_USUARIO" ]; then
    ok "GitHub: conta $GITHUB_USUARIO disponível. Use sempre GH_TOKEN=\"\$(gh auth token --user $GITHUB_USUARIO)\""
    REPO="$(GH_TOKEN="$TOKEN_GH" gh api "repos/$GITHUB_REPO" --jq '[.full_name, (.id | tostring)] | join(" ")' 2>/dev/null)"
    if [ "$REPO" = "$GITHUB_REPO $GITHUB_REPO_ID" ]; then
      ok "GitHub: repositório $GITHUB_REPO, ID $GITHUB_REPO_ID"
    else
      erro "GitHub: não foi possível confirmar $GITHUB_REPO, ID $GITHUB_REPO_ID"
    fi
  else
    erro "GitHub: o token de $GITHUB_USUARIO não respondeu (rede ou login vencido)"
  fi
  unset TOKEN_GH
else
  erro "GitHub: a conta $GITHUB_USUARIO não está logada no gh (gh auth login)"
fi

# Conferir também pushurl. Não imprimir o remoto, que pode conter credenciais.
for direction in fetch push; do
  options=(--all)
  if [ "$direction" = push ]; then options+=(--push); fi
  remote="$(git -C "$DIR" remote get-url "${options[@]}" origin 2>/dev/null)"
  case "${remote%.git}" in
    "https://github.com/$GITHUB_REPO"|"git@github.com:$GITHUB_REPO"|"ssh://git@github.com/$GITHUB_REPO")
      ok "Git: origin ($direction) aponta para $GITHUB_REPO" ;;
    *) erro "Git: origin ($direction) ausente, múltiplo ou diferente de $GITHUB_REPO" ;;
  esac
done

# 1Password: a conta de serviço do agente deve enxergar só o cofre do projeto
if TOKEN_OP="$(security find-generic-password -a "$USER" -s "$OP_CHAVEIRO" -w 2>/dev/null)"; then
  COFRES="$(OP_SERVICE_ACCOUNT_TOKEN="$TOKEN_OP" op vault list --format=json 2>/dev/null \
    | python3 -c 'import sys, json; print(",".join(sorted(v["name"] for v in json.load(sys.stdin))))' 2>/dev/null)"
  unset TOKEN_OP
  if [ "$COFRES" = "$OP_COFRE" ]; then
    ok "1Password: a conta de serviço enxerga só o cofre $OP_COFRE"
  elif [ -z "$COFRES" ]; then
    erro "1Password: a conta de serviço não respondeu (rede ou token revogado)"
  else
    erro "1Password: a conta de serviço enxerga outros cofres ($COFRES); esperado só $OP_COFRE"
  fi
else
  erro "1Password: token da conta de serviço não encontrado nas Chaves do macOS ($OP_CHAVEIRO); rode scripts/configurar-1password.sh"
fi

# MCPs: o hook não consegue chamar MCP; o agente confere antes do primeiro uso na sessão
if [ -n "$SUPABASE_PROJECT_REF" ]; then
  info "MCP Supabase ($MCP_SUPABASE): restrito ao projeto $SUPABASE_PROJECT_REF. Antes do primeiro uso, chamar get_project_url e conferir que responde https://$SUPABASE_PROJECT_REF.supabase.co. Se responder outro endereço, parar"
else
  info "MCP Supabase ($MCP_SUPABASE): antes do primeiro uso, chamar list_organizations e conferir a organização \"${SUPABASE_ORG:-ainda não registrada}\". Se aparecer organização de outro cliente, parar"
fi
info "MCP Vercel ($MCP_VERCEL): list_teams deve retornar apenas $VERCEL_TEAM ($VERCEL_TEAM_ID). Em get_project, conferir $VERCEL_PROJETO ($VERCEL_PROJECT_ID) e accountId da equipe. Entrada: $VERCEL_DEMO_URL"
info "Conta de login do cliente: CLIENTE_LOGIN_ESPERADO na cópia local ou AGENTS.md §7. Os MCPs ainda exigem leitura real nesta sessão"
info "Bloqueados neste projeto (contas de outros clientes): $(printf 'mcp__%s ' $MCPS_BLOQUEADOS)"

if [ "$alertas" -eq 0 ]; then
  RESUMO="Preflight andre-calculos: GitHub e 1Password OK; conferir os MCPs antes do uso"
else
  RESUMO="Preflight andre-calculos: $alertas problema(s); ver o contexto antes de qualquer escrita"
fi

TEXTO="$(printf '%s\n' "PREFLIGHT DE CONTAS do projeto $PROJETO (AGENTS.md §7). Se algo não bater, parar e avisar o Fábio antes de qualquer escrita externa." "${linhas[@]}")"

RESUMO="$RESUMO" TEXTO="$TEXTO" python3 -c '
import json, os
print(json.dumps({
  "systemMessage": os.environ["RESUMO"],
  "hookSpecificOutput": {"hookEventName": "SessionStart", "additionalContext": os.environ["TEXTO"]}
}, ensure_ascii=False))'
exit 0
