# Primeira avaliação do portal

A prévia é exclusiva do computador local. Use apenas informações e documentos fictícios. O acesso sem senha permite trocar de personagem, então quem usa este computador pode experimentar os dois perfis. Não use documentos de clientes nem faça pagamentos.

## Roteiro de apresentação

1. Abra [a entrada da prévia](http://127.0.0.1:3000/entrar) e escolha **Entrar como advogado**. Confira a data, as ações em **Aguardando você**, os trabalhos em execução e a comparação de datas no histórico.
2. Clique em **Novo pedido**. O número sugerido é fictício. Compare hoje com quatro dias úteis, mude a verba e experimente o ponto para digitar. A disponibilidade usa o fuso de São Paulo. Após o corte, em dias sem expediente ou sem espaço suficiente, confira a alternativa sugerida.
3. Use **Adicionar processo**. A simulação considera primeiro os compromissos já assumidos. A data desejada, a conclusão estimada na fila e a entrega prometida têm funções diferentes. Uma urgência pode mudar as previsões dos demais pedidos em edição. A proposta aceita conserva os termos. Solicite as propostas e confira cada uma na pasta.
4. Aceite uma proposta. Envie o documento e o comprovante usando a opção de exemplo em cada envio. O comprovante não confirma o pagamento. Confira o cadeado e a linha do tempo.
5. Escolha **Sair** e entre como André. Abra **Conferência** e confira o Pix. Se preferir começar desse ponto, use o pedido MAR-007. Com o sinal integral, o documento e o aceite, o trabalho aparece no quadro. As propostas abertas ficam à direita no computador.
6. Abra a pasta liberada, inicie a análise, peça esclarecimentos se necessário, inicie o cálculo e envie para revisão. Faça a conferência dos três arquivos de demonstração e confirme a entrega. O cálculo técnico é feito no PJe-Calc. O exemplo de PJC é ilustrativo e não pode ser importado. Os PDFs de exemplo não têm validade contábil e a assinatura é uma declaração simulada.
7. Volte à conta de advogado. Em **Entregues**, baixe os arquivos e use **Solicitar retorno**. MAR-001 exemplifica isenção e MAR-002 exemplifica uma tarifa de R$ 180. Em **Novo pedido**, experimente também o retorno vindo de outro contador. Anexe o PDF anterior, escolha a alteração e confira os prazos. A pasta original continua disponível.
8. No perfil do André, revise **Configurações**, **Clientes**, **Acessos a arquivos** e **Como funciona**. A segunda cliente fictícia, Sofia, tem pagamento ao final. Ela fica em **Ver outra conta fictícia** na entrada.

## Funcionamento local

Na pasta `app`, use Node 22.13 ou superior e as dependências do arquivo de versões. Inicie com `npm run review` e use exatamente o endereço acima. O modo exige a origem local, sem Vercel e sem configuração de Supabase. Os exemplos são criados no primeiro acesso. As alterações e os anexos ficam no servidor local em `.data/revisao-portal/portal.sqlite`, fora do Git. A base de testes é separada. Arquivos de demonstração têm limite de 3 MB por arquivo e 12 MB por envio completo.

A simulação inclui até 30 linhas por lote. A tabela inicial utiliza capacidade diária fictícia de 600 minutos, corte às 18h, piso de R$ 600 e folga de dois dias úteis. O preço considera o serviço principal, verbas adicionais, esforço, ocupação e urgência. O tempo comum de preparação é contado uma vez. Confirme condições e capacidade reais com o responsável antes de uma eventual adoção.

O modo local habilita as novas telas nas rotas de trabalho. As funcionalidades online mantêm o fluxo anterior. A integração com Supabase e Storage requer adaptação própria. O modo de demonstração local não deve ser exposto à internet.

Para reproduzir a jornada automatizada quando necessário, use `ANDRE_REVIEW_TEST=1 npm run review` com a porta livre e, em outro terminal da pasta `app`, `ANDRE_REVIEW_TEST=1 node scripts/review-flow.mjs`. Isso utiliza `teste.sqlite`. A jornada pressupõe capacidade para o pedido de exemplo. Os casos determinísticos estão em `src/modules/review/review.test.ts`.
