# Primeira avaliação do portal

Use apenas informações e documentos fictícios. Quem acessa a demonstração pode escolher as visões do advogado e do André, sem senha. Nunca envie documentos de clientes nem faça pagamentos. Consulte o estado da publicação em [Onde estamos](../../plan.md#onde-estamos).

## Roteiro de apresentação

1. Abra [a entrada do portal](https://project-rucji.vercel.app/entrar) ou [a prévia local](http://127.0.0.1:3000/entrar) e escolha **Entrar como advogado**. Confira a data, as ações em **Aguardando você**, os trabalhos em execução e a comparação de datas no histórico.
2. Clique em **Novo pedido**. O número sugerido é fictício. Compare hoje com quatro dias úteis, mude a verba e experimente o ponto para digitar. A disponibilidade usa o fuso de São Paulo. Após o corte, em dias sem expediente ou sem espaço suficiente, confira a alternativa sugerida.
3. Use **Adicionar processo**. A simulação considera primeiro os compromissos já assumidos. A data desejada, a conclusão estimada na fila e a entrega prometida têm funções diferentes. Uma urgência pode mudar as previsões dos demais pedidos em edição. A proposta aceita conserva os termos. Solicite as propostas e confira cada uma na pasta.
4. Aceite uma proposta. Envie o documento e o comprovante usando a opção de exemplo em cada envio. O comprovante não confirma o pagamento. Confira o cadeado e a linha do tempo.
5. Escolha **Sair** e entre como André. Abra **Conferência** e confira o Pix. Se preferir começar desse ponto, use o pedido MAR-007. Com o sinal integral, o documento e o aceite, o trabalho aparece no quadro. As propostas abertas ficam à direita no computador.
6. Abra a pasta liberada, inicie a análise, peça esclarecimentos se necessário, inicie o cálculo e envie para revisão. Faça a conferência dos três arquivos de demonstração e confirme a entrega. O cálculo técnico é feito no PJe-Calc. O exemplo de PJC é ilustrativo e não pode ser importado. Os PDFs de exemplo não têm validade contábil e a assinatura é uma declaração simulada.
7. Volte à conta de advogado. Em **Entregues**, baixe os arquivos e use **Solicitar retorno**. MAR-001 exemplifica isenção e MAR-002 exemplifica uma tarifa de R$ 180. Em **Novo pedido**, experimente também o retorno vindo de outro contador. Anexe o PDF anterior, escolha a alteração e confira os prazos. A pasta original continua disponível.
8. No perfil do André, revise **Configurações**, **Clientes**, **Acessos a arquivos** e **Como funciona**. A segunda cliente fictícia, Sofia, tem pagamento ao final. Na prévia local, ela fica em **Ver outra conta fictícia** na entrada. Online, o terceiro perfil permanece reservado à verificação de isolamento.

## Funcionamento na Vercel

A validação exige o projeto, o domínio, o banco e o modo descritos na [operação da demonstração](operacao.md). O primeiro acesso aos pedidos prepara dez exemplos novos, de MAR-001 a MAR-010. O servidor confirma o perfil da sessão e salva cada alteração com a revisão esperada. Se outra pessoa gravar antes, recarregue a tela e confira o pedido. As contas de demonstração são compartilhadas.

Em **Consultar a demonstração anterior**, o advogado encontra os processos, rascunhos e checklist originais. André pode consultar o painel e os pedidos anteriores. O Planejamento continua usando o mesmo histórico. A prévia local e a área online têm bases independentes.

Use os exemplos de arquivos ou anexe documentos fictícios de até 3 MB cada, respeitando 3,8 MB por envio online. O servidor só solicita a leitura privada por 45 segundos depois de autorizar e registrar o acesso. O portal não entrega links de armazenamento ao navegador.

## Funcionamento local

Na pasta `app`, use Node 22.13 ou superior e as dependências do arquivo de versões. Inicie com `npm run review` e use exatamente o endereço acima. O modo exige a origem local, sem Vercel e sem configuração de Supabase. Os exemplos são criados no primeiro acesso. As alterações e os anexos ficam no servidor local em `.data/revisao-portal/portal.sqlite`, fora do Git. A base de testes é separada. Arquivos de demonstração têm limite de 3 MB por arquivo e 12 MB por envio completo.

A simulação inclui até 30 linhas por lote. A tabela inicial utiliza capacidade diária fictícia de 600 minutos, corte às 18h, piso de R$ 600 e folga de dois dias úteis. O preço considera o serviço principal, verbas adicionais, esforço, ocupação e urgência. O tempo comum de preparação é contado uma vez. Confirme condições e capacidade reais com o responsável antes de uma eventual adoção.

O servidor local deve permanecer em 127.0.0.1. A Vercel usa a sessão do Supabase e a área privada da migração 0123. Não publicar o arquivo SQLite nem copiar sessões, anexos ou pedidos locais para o servidor.

Para reproduzir a jornada automatizada quando necessário, use `ANDRE_REVIEW_TEST=1 npm run review` com a porta livre e, em outro terminal da pasta `app`, `ANDRE_REVIEW_TEST=1 node scripts/review-flow.mjs`. Isso utiliza `teste.sqlite`. A jornada pressupõe capacidade para o pedido de exemplo. Os casos determinísticos estão em `src/modules/review/review.test.ts`.
