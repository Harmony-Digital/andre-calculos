export type TrainingRole = "lawyer" | "calculator";

export type TrainingStep = {
  id: string;
  code: string;
  role: TrainingRole;
  title: string;
  shortTitle: string;
  summary: string;
  where: string;
  actions: readonly string[];
  result: string;
  attention?: string;
  link?: { href: string; label: string };
};

export const trainingSteps: readonly TrainingStep[] = [
  {
    id: "advogado-pedido",
    code: "A1",
    role: "lawyer",
    title: "O advogado abre o pedido",
    shortTitle: "Informar o que precisa",
    summary: "Checklist e dados do processo dão contexto ao orçamento.",
    where: "Área do advogado → Novo pedido",
    actions: [
      "O advogado informa o processo, o tipo de cálculo, o lado representado e os dados solicitados nas etapas do checklist.",
      "Ele confere as datas, a urgência, as verbas e os documentos necessários. Um rascunho pode ser retomado antes de concluir.",
      "Na revisão final, confere as respostas antes de solicitar a proposta. Quando faltar informação, ela deve ser esclarecida; não invente dados para completar o pedido.",
    ],
    result: "O pedido e suas respostas ficam associados à pasta do processo.",
    attention:
      "Na demonstração, novos orçamentos são simulações identificadas e não podem ser usados para contratação real.",
  },
  {
    id: "andre-orcamento",
    code: "B1",
    role: "calculator",
    title: "Confira a proposta e ajuste quando necessário",
    shortTitle: "Conferir o orçamento",
    summary: "Serviços, preço, condições e prazo precisam fazer sentido.",
    where: "Pedidos → pasta do processo → proposta",
    actions: [
      "Abra Pedidos e consulte a proposta ligada ao pedido. Confira os serviços, valores, sinal, saldo, validade e data de entrega.",
      "Se houver necessidade de alterar valores antes da contratação, abra Ajustar orçamento, informe os novos valores unitários e escreva o motivo. Confira o total antes de Criar nova versão.",
      "A nova versão fica no histórico e exige uma nova decisão do advogado. A versão anterior permanece consultável; não deve ser tratada como vigente.",
    ],
    result:
      "O advogado consulta uma proposta discriminada, com condições claras e histórico preservado.",
    attention:
      "O ajuste não altera uma proposta já contratada. Preços, calendário e capacidade reais ainda precisam ser aprovados para o lançamento.",
    link: { href: "/painel/pedidos", label: "Abrir pedidos" },
  },
  {
    id: "advogado-contratacao",
    code: "A2",
    role: "lawyer",
    title: "O advogado confirma e envia os documentos",
    shortTitle: "Aceitar, pagar e enviar",
    summary:
      "O aceite, a condição financeira e os arquivos formam a entrada do trabalho.",
    where: "Proposta → confirmação da contratação; pasta → Documentos",
    actions: [
      "Na proposta apta à contratação, o advogado confere serviços, prazo e termos e confirma expressamente o aceite. O André não aceita a proposta em nome dele.",
      "O advogado segue a condição de pagamento apresentada. No fluxo manual, realiza a transferência e aguarda a conferência do André; cliente com contrato segue a condição de pagamento no final.",
      "Na aba Documentos da pasta, envia o processo e os documentos solicitados. Aguarda a confirmação do envio antes de considerar o arquivo disponível.",
    ],
    result:
      "A pasta reúne a contratação e os documentos necessários para a conferência de entrada.",
    attention:
      "Simulações não aceitam contratação. Na demonstração, os casos já preparados permitem conhecer as etapas sem cobrar ou enviar mensagens reais.",
  },
  {
    id: "andre-fila",
    code: "B2",
    role: "calculator",
    title: "Confira as condições para entrar na fila",
    shortTitle: "Liberar a entrada na fila",
    summary:
      "Proposta aceita, documento mínimo e sinal confirmado ou cliente com contrato.",
    where: "Pasta → Resumo; Clientes; Fila de trabalho",
    actions: [
      "No Resumo da pasta, confira a proposta aceita e a situação do sinal. No fluxo Pix manual, confira o recebimento fora do portal antes de usar Confirmar sinal recebido.",
      "Quando existir acordo de pagamento no final, registre a condição em Clientes com o motivo correspondente. Isso dispensa o sinal, mas não cria pagamento nem substitui o aceite.",
      "Confira o documento mínimo confirmado. Só com aceite, condição financeira apta e documento o pedido entra na fila. Abra Fila de trabalho e organize o início pelo prazo interno.",
    ],
    result:
      "O pedido apto aparece na fila; o que falta continua identificado na pasta.",
    attention:
      "Falta aceite, sinal/contrato ou documento? Resolva a pendência antes de iniciar. Não confirme pagamento apenas para avançar a etapa.",
    link: { href: "/painel/fila", label: "Abrir fila de trabalho" },
  },
  {
    id: "advogado-esclarecimentos",
    code: "A3",
    role: "lawyer",
    title: "O advogado responde aos esclarecimentos",
    shortTitle: "Responder e complementar",
    summary: "Dúvidas e informações complementares ficam na própria pasta.",
    where: "Pasta → Mensagens e Decisões",
    actions: [
      "Quando precisar de informação, explique ao advogado exatamente o que falta e a qual pedido ou documento a dúvida se refere.",
      "O advogado responde em Mensagens e envia complementos pela pasta. Nas decisões técnicas disponíveis para confirmação, ele consulta a origem e registra sua concordância explicitamente.",
      "Depois da resposta, confira o conteúdo antes de retomar o trabalho. Uma mensagem recebida não significa que a dúvida técnica foi resolvida.",
    ],
    result:
      "As respostas e confirmações ficam ligadas ao processo, sem depender de conversas dispersas.",
    attention:
      "Os documentos devem permanecer na pasta privada. WhatsApp, quando habilitado, serve para avisos; não é o canal de circulação dos arquivos.",
  },
  {
    id: "andre-analise",
    code: "B3",
    role: "calculator",
    title: "Leia, organize o índice e registre as decisões",
    shortTitle: "Analisar o processo",
    summary: "Cada escolha técnica precisa de contexto e origem.",
    where: "Pasta → Documentos, Índice, Decisões e Mensagens",
    actions: [
      "No Resumo, em Andamento do pedido, escolha Iniciar análise e use Registrar etapa. Abra os documentos confirmados e, na aba Índice, registre as peças e páginas para voltar aos trechos relevantes.",
      "Em Decisões, registre o parâmetro, a escolha, a origem, a página e a justificativa. Quando não houver fonte suficiente, identifique como premissa e peça esclarecimento ao advogado.",
      "Se faltar informação, no Resumo escolha Aguardar informações do cliente, descreva o motivo e registre a etapa. Após conferir a resposta, use Retomar trabalho; os prazos não são estendidos automaticamente.",
    ],
    result:
      "O cálculo começa com documentos organizados e escolhas técnicas rastreáveis.",
    attention:
      "Abrir um PDF não confirma leitura humana. A conferência de páginas lidas e correspondências entre versões exige declaração explícita do André.",
    link: { href: "/painel/pedidos", label: "Consultar as pastas dos pedidos" },
  },
  {
    id: "advogado-acompanhamento",
    code: "A4",
    role: "lawyer",
    title: "O advogado acompanha a linha do tempo",
    shortTitle: "Acompanhar o andamento",
    summary: "Etapas, mensagens e registros ficam reunidos no processo.",
    where: "Pasta → Resumo e Linha do tempo",
    actions: [
      "O advogado abre a pasta para consultar o pedido, a proposta vigente, os documentos e as informações de andamento disponíveis.",
      "Na Linha do tempo, consulta os eventos registrados no processo. Para uma dúvida, usa Mensagens, mantendo o assunto junto dos documentos e decisões.",
      "Você mantém as etapas atualizadas conforme o trabalho acontece. Não use o status de entregue para sinalizar apenas que o cálculo começou ou está quase pronto.",
    ],
    result:
      "O advogado acompanha o mesmo histórico que dá contexto à execução do serviço.",
  },
  {
    id: "andre-calculo",
    code: "B4",
    role: "calculator",
    title: "Faça o cálculo no PJe-Calc",
    shortTitle: "Calcular no PJe-Calc",
    summary: "O cálculo é feito fora do portal, sob sua responsabilidade.",
    where: "PJe-Calc; pasta do portal como referência de trabalho",
    actions: [
      "Com a análise concluída, no Resumo escolha Iniciar cálculo e use Registrar etapa. Trabalhe no PJe-Calc usando os documentos e as decisões conferidas na pasta.",
      "Confira os parâmetros, períodos, verbas e a data-base do trabalho. Se surgir uma dúvida, volte à análise e solicite o esclarecimento necessário antes de finalizar.",
      "Prepare o PDF do cálculo, o arquivo .PJC e o parecer técnico. Ao concluir o cálculo, no Resumo escolha Enviar para revisão e registre a etapa. A revisão e a assinatura do parecer são suas.",
    ],
    result: "Os três arquivos do trabalho ficam prontos para revisão e envio.",
    attention:
      "O portal não executa o cálculo no PJe-Calc nem gera um PJC atualizado automaticamente. Leitura e extração por IA fazem parte de uma etapa futura.",
  },
  {
    id: "advogado-entrega",
    code: "A5",
    role: "lawyer",
    title: "O advogado consulta a entrega liberada",
    shortTitle: "Receber e baixar",
    summary:
      "PDF, PJC e parecer ficam disponíveis conforme a regra da entrega.",
    where: "Pasta → Resumo → Entregas confirmadas",
    actions: [
      "Depois da sua confirmação de entrega, o advogado consulta os arquivos e os dados do trabalho no Resumo da pasta.",
      "O acesso respeita a regra financeira registrada para aquela entrega. Se o saldo for uma condição de liberação, confira essa situação antes de orientar o download.",
      "O advogado baixa os arquivos liberados pela própria pasta. Dúvidas ou pedidos de esclarecimento continuam em Mensagens, preservando o histórico.",
    ],
    result:
      "A entrega revisada fica vinculada ao pedido e os acessos autorizados são registrados.",
    attention:
      "Um registro de acesso comprova a autorização para visualizar ou baixar; não prova leitura humana nem o recebimento completo do arquivo.",
  },
  {
    id: "andre-entrega",
    code: "B5",
    role: "calculator",
    title: "Revise e confirme a entrega",
    shortTitle: "Revisar, assinar e entregar",
    summary: "A conferência do André vem antes da liberação ao advogado.",
    where: "Pasta → Documentos e Resumo → Confirmar entrega do pedido",
    actions: [
      "Envie os arquivos em Entregas e aguarde a confirmação dos uploads. No pedido em revisão, abra Confirmar entrega do pedido e selecione o PDF do cálculo, o PJC e o parecer assinado correspondentes.",
      "Confira que o PJC está liquidado e tem CPF ou CNPJ cadastrado. Informe a versão do PJe-Calc e o mês da tabela de índices; revise valores, documentos, assinatura, nome e CRC.",
      "Confira a regra de liberação e a situação financeira da entrega. Só depois da revisão explícita use Confirmar entrega e consulte o resultado no Resumo.",
    ],
    result:
      "A entrega registra os arquivos e versões conferidos, sem substituir silenciosamente uma entrega anterior.",
    attention:
      "Se houver erro, volte ao cálculo ou ao envio antes de confirmar. A conferência humana da assinatura não equivale a validação automática ICP-Brasil, ainda pendente no planejamento.",
    link: { href: "/painel/acessos", label: "Consultar acessos aos arquivos" },
  },
  {
    id: "advogado-atualizacao",
    code: "A6",
    role: "lawyer",
    title: "O advogado pede uma atualização",
    shortTitle: "Solicitar atualização",
    summary: "O novo trabalho nasce na mesma pasta, preservando o original.",
    where: "Pasta → Resumo → pedido entregue → Solicitar atualização",
    actions: [
      "O advogado escolhe a entrega de origem e solicita a atualização. Seleciona o PJC liberado ou registra que o arquivo está ausente para enviar um arquivo próprio depois.",
      "O portal abre outro pedido. O checklist herdado é um rascunho: o advogado revisa as nove etapas, informa nova data-base e confirma a revisão e o PJC.",
      "O pedido de atualização recebe proposta e contratação próprias. Aceite, sinal, pagamentos e concordâncias do trabalho anterior não são uma aprovação do novo trabalho.",
    ],
    result:
      "A pasta mantém o original entregue e um pedido separado para a atualização.",
    attention:
      "Na demonstração, o PJC disponível é uma amostra de armazenamento; não representa um cálculo válido exportado pelo PJe-Calc.",
  },
  {
    id: "andre-atualizacao",
    code: "B6",
    role: "calculator",
    title: "Retome pela origem e confira o que mudou",
    shortTitle: "Retomar sem perder a origem",
    summary:
      "Documentos novos e PJC guardado ajudam a preparar outro trabalho.",
    where: "Pasta → Resumo, Documentos e Índice",
    actions: [
      "No Resumo, consulte a Origem da atualização e o PJC associado. Confira a nova contratação e as condições de entrada do pedido; o original deve continuar entregue e preservado.",
      "Se houver PDF novo, envie outro arquivo. Em Índice → Conferir versões e páginas lidas, declare as páginas e vincule explicitamente a versão anterior. Confirme as correspondências antes de reaproveitar referências.",
      "Revise o que é novo, alterado ou ainda não conferido. Faça o novo cálculo no PJe-Calc a partir da origem adequada, revise e entregue novos arquivos pelo mesmo ciclo de execução.",
    ],
    result:
      "A atualização conserva sua própria trilha de trabalho sem apagar o histórico anterior.",
    attention:
      "Referências de páginas podem ser reaproveitadas após conferência. Decisões, concordâncias do advogado e aprovações não são copiadas automaticamente.",
    link: { href: "/painel/pedidos", label: "Abrir pedidos e atualizações" },
  },
];

export const trainingStages = [
  {
    title: "Do pedido à proposta",
    lawyer: "advogado-pedido",
    calculator: "andre-orcamento",
    handoff: "right",
  },
  {
    title: "Condições para começar",
    lawyer: "advogado-contratacao",
    calculator: "andre-fila",
    handoff: "right",
    decision: "entry",
  },
  {
    title: "Análise e esclarecimentos",
    lawyer: "advogado-esclarecimentos",
    calculator: "andre-analise",
    handoff: "left",
  },
  {
    title: "Execução do trabalho",
    lawyer: "advogado-acompanhamento",
    calculator: "andre-calculo",
    handoff: "right",
    decision: "review",
  },
  {
    title: "Entrega ao advogado",
    lawyer: "advogado-entrega",
    calculator: "andre-entrega",
    handoff: "left",
  },
  {
    title: "Quando houver atualização",
    lawyer: "advogado-atualizacao",
    calculator: "andre-atualizacao",
    handoff: "right",
  },
] as const;

export const deliveryChecklist = [
  "PDF do cálculo, PJC e parecer assinado são os arquivos corretos do pedido.",
  "Uploads confirmados; PJC liquidado e com CPF ou CNPJ cadastrado.",
  "Versão do PJe-Calc, mês dos índices, nome e CRC conferidos.",
  "Cálculo e assinatura revisados pelo André; regra de liberação conferida.",
] as const;
