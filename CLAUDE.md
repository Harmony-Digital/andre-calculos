# CLAUDE.md

@AGENTS.md

## Retomada por módulo

**Referência de 15/12/2026.** A [demonstração](https://project-rucji.vercel.app/entrar) está publicada com os ajustes da primeira rodada. O guia em PDF e os vídeos estão prontos para o Fábio. A devolutiva do André continua pendente. A aprovação do PR 72 e a falha posterior da execução 91 da `main` estão registradas separadamente em [Onde estamos](plan.md#onde-estamos).

1. Leia o [fechamento do M1](plan.md#fechamento-do-m1), os [insumos pendentes](plan.md#insumos-pendentes) e a [ordem de execução](plan.md#ordem-de-execução-m1-m2-e-preparo-local-do-m3). A branch de retomada é `codex/fechamento-m1`, criada após o registro `3bfaeb5`. Documente cada módulo antes de passar ao seguinte. O GATE é de Fábio.
2. Para demonstrar, use o [roteiro](docs/validacao/primeira-avaliacao.md) e os [materiais já gerados](plan.md#materiais-da-primeira-avaliação). Os dois perfis são públicos e compartilhados, sem senha. Use apenas dados fictícios. André acessa **Como funciona** e **Planejamento** pelo perfil de calculista.
3. O M1 depende do CI. A [correção do ensaio de preferências](plan.md#m235i-preferências-no-computador-após-o-pr-72) está no [PR 73](plan.md#validação-do-pr-73). Confira a revisão testada e o [roteiro de acessos](docs/fechamento-m1.md) antes de retomar. O incidente anterior do PDF foi tratado no PR 72. Preserve os limites e a limpeza do teste. Não repita a publicação ou as migrações por simples retomada.
4. O Hub é o gestor de tarefas interno da Harmony. Use o plano local até receber os códigos de importação e conferir `hub_whoami`. Os MCPs de produção e as proteções de acesso estão no [guia de contas](AGENTS.md#7-contas-acessos-e-preflight).

## Notas específicas do Claude Code

- As regras de trabalho ficam no [AGENTS.md](AGENTS.md). O estado atualizado da entrega, o checklist e as evidências ficam no [plan.md](plan.md#onde-estamos). Esses registros e o Git têm precedência sobre o resumo datado e a conversa anterior.
- **Encerrar o trabalho:** antes de fechar, peça "encerre a sessão". O agente cumpre a parte "Fim" do `AGENTS.md` §4: atualiza o `plan.md`, registra a execução e faz o commit. Assim nada se perde se a sessão terminar no meio de uma tarefa.
- **Skills a carregar quando couber:**
  - `claude-api`: qualquer código que chame o Claude (M4 e M5);
  - `frontend-design`: telas novas;
  - `security-review` e `code-review`: antes de juntar na `main`;
  - `dataviz`: gráficos do painel.
- **Contas.** Confira o preflight do hook `SessionStart` e siga a [conferência de destinos](AGENTS.md#7-contas-acessos-e-preflight). Para banco e hospedagem, use somente `andre-calculos-supabase` e `andre-calculos-vercel`. O GitHub usa a conta indicada na §7 via CLI. O MCP `andre-calculos-elevenlabs` foi usado no Codex apenas para a narração do vídeo. Mostrar os arquivos existentes dispensa uma nova autorização ou geração.
- **Segredos:** o Claude Code usa só a conta de serviço `sa-andre-calculos-agente`, que lê apenas o cofre `proj-andre-calculos` (`AGENTS.md` §7.1). Rode comandos com segredo pelo `op run` e nunca mostre um valor na conversa. Se o 1Password pedir Touch ID durante a sessão, pare: é a conta pessoal do Fábio.
- **Plan mode** para tarefas que mexem em migrations ou em mais de três arquivos.
- A memória automática do Claude Code complementa, mas não substitui, o `plan.md`.
