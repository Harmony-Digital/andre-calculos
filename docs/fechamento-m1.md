# O que conferir antes de liberar o portal

Use este roteiro com o [checklist do M1](../plan.md#fechamento-do-m1). O resultado de cada conferência fica no plano. Informe apenas se conseguiu concluir cada passo. Não encaminhe chaves, senhas, códigos de recuperação ou capturas dos cofres.

## 1. Proteger o acesso do André

Abra a [segurança do Google](https://myaccount.google.com/security) no perfil exclusivo do projeto. Confira o e-mail exibido antes de prosseguir. Combine com André a recuperação da conta pelo celular e pelo e-mail dele. Confirme a verificação em duas etapas por aplicativo e guarde o acesso no cofre reservado às pessoas responsáveis. O agente não precisa entrar nessa conta.

## 2. Separar os acessos de teste

No 1Password, use o cofre de desenvolvimento `proj-andre-calculos`. Procure os itens existentes antes de criar outros. Cada nome de campo abaixo precisa coincidir com o do serviço.

| Item | Campos | Origem |
|---|---|---|
| Supabase | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | Ambiente isolado de desenvolvimento. Se só existir o projeto hospedado da demonstração, mantenha os testes no banco local temporário até definir um destino separado. Nunca copie as credenciais de Production. |
| Resend | `RESEND_API_KEY` | Confira o login da conta existente e crie uma [chave de envio](https://resend.com/api-keys) para desenvolvimento. Limite a chave ao domínio de teste quando disponível. Não envie mensagens nesta etapa. |
| Hub | `HUB_API_KEY` | Chave do agente restrita ao projeto certo, depois da conferência do passo 3. |

O agente confere os nomes e testa a inicialização sem revelar valores. As [variáveis da Vercel](variaveis-producao.md) seguem um procedimento separado. Preserve as configurações da demonstração.

## 3. Localizar o projeto no Hub

O [Hub da Harmony](https://hub.harmonydigital.com.br) é a ferramenta interna da equipe para acompanhar as tarefas do desenvolvimento. O quadro Planejamento dentro do portal serve para o André organizar o lançamento.

1. Procure o projeto pelo cliente e pelo nome do portal. Se encontrar tarefas importadas, preserve os códigos existentes e reconcilie o plano antes de fazer nova importação.
2. Se ainda não houver cadastro, o responsável da Harmony cria o projeto. Em **Editar projeto → Importar o plan.md**, escolha o [plano local atualizado](../plan.md) e clique em **Ver o que entra**.
3. Confira os marcos, as tarefas, os critérios de aceite e os avisos. Pare se houver duplicações ou divergências. Após a importação, baixe o arquivo com os códigos e preserve uma cópia para comparar com o plano local.
4. Com a chave no cofre, o agente confirma a identidade e o projeto por `hub_whoami` antes da primeira sincronização.

## 4. Decidir o que fazer com a hospedagem

Para continuar a avaliação fictícia, mantenha o domínio atual e os envios desligados. Antes de liberar vendas, decida como atender aos [limites de hospedagem e armazenamento](../plan.md#limites-dos-planos-gratuitos). A proposta é manter o requisito de arquivos grandes, garantir [cópia diária recuperável](operacao.md) e rodar a fila a cada cinco minutos em ambiente compatível com uso comercial. Qualquer custo ou mudança de infraestrutura precisa de aprovação.

Na [página Git da Vercel](https://vercel.com/projeto-andre1/andre-calculos/settings/git), confira a equipe **Projeto Andre**, o projeto **andre-calculos**, o repositório `Harmony-Digital/andre-calculos`, a pasta `app` e a branch `main`. Não altere a instalação da organização ou os outros projetos. Conectar o repositório pode iniciar uma implantação. Aguarde a autorização de publicação.
