import type { LaunchCatalogTask, LaunchGroupKey } from "./types";
export const launchGroups: {
  key: LaunchGroupKey;
  label: string;
  description: string;
}[] = [
  {
    key: "brand",
    label: "Descoberta e marca",
    description: "Definir para quem é o serviço e como ele será apresentado.",
  },
  {
    key: "identity",
    label: "Identidade e materiais",
    description: "Transformar a marca escolhida em uma identidade consistente.",
  },
  {
    key: "product",
    label: "Produto e operação",
    description:
      "Preparar o serviço, o atendimento e os cuidados com os dados.",
  },
  {
    key: "sales",
    label: "Comercial e pagamentos",
    description: "Definir a oferta, os preços e o caminho da venda.",
  },
  {
    key: "marketing",
    label: "Divulgação",
    description: "Explicar o produto e preparar os canais de chegada.",
  },
  {
    key: "launch",
    label: "Validação e lançamento",
    description: "Testar com advogados antes de ampliar a divulgação.",
  },
];

export const launchCatalog: LaunchCatalogTask[] = [
  {
    key: "brand-briefing",
    group: "brand",
    title: "Responder ao briefing da marca",
    description:
      "Reunir as escolhas do André antes de criar nomes e identidade.",
    ownerLabel: "André e Harmony",
    initialStatus: "todo",
    checklist: [
      "Quem será o público principal: advogado autônomo, escritório ou departamento jurídico?",
      "Quais serviços, regiões e tipos de processo entram no lançamento?",
      "Quais três características a marca deve transmitir?",
      "Qual tom de voz prefere e que diferenciais consegue comprovar?",
      "Quais nomes, palavras, cores e estilos devem ser evitados?",
    ],
  },
  {
    key: "brand-names",
    group: "brand",
    title: "Criar sugestões de nomes",
    description:
      "Preparar opções coerentes com o briefing, com explicação simples de cada proposta.",
    ownerLabel: "Harmony",
    initialStatus: "todo",
    dependsOn: ["brand-briefing"],
    checklist: [
      "Criar uma lista curta de nomes com significado e pronúncia.",
      "Verificar se o nome funciona para o público escolhido.",
      "Apresentar as opções ao André, sem definir por ele.",
    ],
  },
  {
    key: "brand-name-choice",
    group: "brand",
    title: "Escolher o nome e conferir disponibilidade",
    description:
      "Decidir o nome com o André e planejar as verificações de marca e domínio.",
    ownerLabel: "André e Harmony",
    initialStatus: "todo",
    dependsOn: ["brand-names"],
    checklist: [
      "Escolher o nome preferido e uma alternativa.",
      "Pesquisar disponibilidade de marca e avaliar a consulta ao INPI.",
      "Consultar domínios sem comprar nesta etapa; manter o endereço atual da Vercel.",
      "Lembrar que domínio disponível não comprova disponibilidade da marca.",
    ],
  },
  {
    key: "brand-professional",
    group: "brand",
    title: "Confirmar identificação profissional e contatos",
    description:
      "Substituir os dados fictícios somente após a conferência do responsável técnico.",
    ownerLabel: "André",
    initialStatus: "todo",
    checklist: [
      "Confirmar nome profissional, categoria e CRC com UF.",
      "Definir pessoa ou empresa contratante e emissora fiscal.",
      "Conferir os contatos e horários que podem aparecer publicamente.",
    ],
  },
  {
    key: "identity-logo",
    group: "identity",
    title: "Criar e aprovar a logomarca",
    description:
      "Desenhar a marca a partir do nome escolhido, com versões adequadas ao uso digital.",
    ownerLabel: "André e Harmony",
    initialStatus: "todo",
    dependsOn: ["brand-name-choice"],
    checklist: [
      "Preparar proposta de logomarca e suas aplicações.",
      "Conferir leitura em tamanho pequeno e em fundos claros e escuros.",
      "Aprovar e guardar os arquivos finais de uso.",
    ],
  },
  {
    key: "identity-system",
    group: "identity",
    title: "Criar o design system e o design.md",
    description:
      "Registrar as regras visuais que o portal e os materiais deverão seguir.",
    ownerLabel: "Harmony",
    initialStatus: "todo",
    dependsOn: ["identity-logo"],
    checklist: [
      "Definir cores, tipografia, espaçamento, ícones e estados dos componentes.",
      "Conferir contraste e acessibilidade.",
      "Documentar tokens, exemplos e regras de uso no design.md.",
    ],
  },
  {
    key: "identity-portal",
    group: "identity",
    title: "Aplicar a marca ao portal",
    description: "Atualizar o visual mantendo os fluxos já construídos.",
    ownerLabel: "Harmony",
    initialStatus: "todo",
    dependsOn: ["identity-system"],
    checklist: [
      "Aplicar nome, logomarca, cores e tipografia.",
      "Atualizar identificação e exemplos autorizados.",
      "Conferir telas de celular e computador.",
    ],
  },
  {
    key: "identity-materials",
    group: "identity",
    title: "Preparar modelos de apresentação e documentos",
    description:
      "Usar a mesma identidade em propostas, apresentações e divulgação.",
    ownerLabel: "Harmony",
    initialStatus: "todo",
    dependsOn: ["identity-system", "brand-professional"],
    checklist: [
      "Criar modelos de proposta e apresentação do serviço.",
      "Padronizar capa, assinatura e materiais de apoio.",
      "Conferir nome e CRC nas peças que os exigem.",
    ],
  },
  {
    key: "product-demo",
    group: "product",
    title: "Preparar a plataforma para a primeira demonstração",
    description:
      "O portal tem duas visões com processos fictícios para apresentar os fluxos. Isso não equivale à operação comercial liberada.",
    ownerLabel: "Harmony",
    initialStatus: "done",
    checklist: [
      "Disponibilizar entrada de demonstração como advogado e como André.",
      "Preparar exemplos fictícios de orçamento, andamento e entrega.",
      "Manter pagamentos, mensagens e demais provedores reais desligados.",
    ],
  },
  {
    key: "product-service",
    group: "product",
    title: "Fechar o escopo dos serviços e das entregas",
    description:
      "Deixar claro o que cada contratação inclui e o que exige análise ou orçamento separado.",
    ownerLabel: "André",
    initialStatus: "todo",
    checklist: [
      "Definir os serviços oferecidos no lançamento.",
      "Confirmar PDF do cálculo, PJC, parecer e itens opcionais.",
      "Definir quando o checklist basta e quando é necessária análise manual.",
    ],
  },
  {
    key: "product-deadlines",
    group: "product",
    title: "Definir prazos, capacidade e calendário",
    description:
      "Prometer somente entregas compatíveis com a agenda e o prazo processual conferido.",
    ownerLabel: "André",
    initialStatus: "todo",
    dependsOn: ["product-service"],
    checklist: [
      "Definir prazos por complexidade e condições para urgência.",
      "Conferir folga, feriados locais e calendário dos tribunais atendidos.",
      "Combinar capacidade de atendimento e tratamento das pendências do advogado.",
    ],
  },
  {
    key: "product-support",
    group: "product",
    title: "Organizar atendimento e rotina do André",
    description:
      "Combinar como receber dúvidas, acompanhar pedidos e revisar entregas.",
    ownerLabel: "André e Harmony",
    initialStatus: "todo",
    checklist: [
      "Definir canais, responsável, horários e prazo de resposta.",
      "Estabelecer conferência diária da fila e dos prazos.",
      "Treinar leitura, decisões técnicas, revisão, assinatura e entrega no portal.",
    ],
  },
  {
    key: "product-policies",
    group: "product",
    title: "Aprovar garantia, revisões e condições de contratação",
    description:
      "Trocar exemplos por condições comerciais aprovadas antes de contratar de verdade.",
    ownerLabel: "André e Harmony",
    initialStatus: "todo",
    dependsOn: ["product-service"],
    checklist: [
      "Definir o que é correção, esclarecimento ou novo serviço.",
      "Aprovar cancelamento, garantia e reembolso com revisão adequada.",
      "Revisar termos e política de privacidade.",
      "Definir a liberação da entrega em relação ao pagamento do saldo.",
    ],
  },
  {
    key: "product-security",
    group: "product",
    title: "Conferir segurança, retenção e recuperação",
    description:
      "Definir os cuidados com documentos e como recuperar dados e arquivos quando necessário.",
    ownerLabel: "André e Harmony",
    initialStatus: "todo",
    checklist: [
      "Aprovar prazo de retenção e tratamento de pedidos de exclusão.",
      "Conferir acesso restrito aos processos e registros de acesso.",
      "Definir backup do banco e dos bytes dos arquivos privados.",
      "Ensaiar recuperação antes de ativar a operação real.",
    ],
  },
  {
    key: "product-notifications",
    group: "product",
    title: "Configurar e testar os avisos do serviço",
    description:
      "Preparar contas e destinatários de teste antes de habilitar mensagens reais.",
    ownerLabel: "Harmony",
    initialStatus: "todo",
    checklist: [
      "Definir quais avisos o André e o advogado precisam receber.",
      "Configurar e-mail e canal de avisos aprovados nas contas do cliente.",
      "Testar entrega e preferências com destinatários autorizados.",
      "Manter documentos de processo dentro do portal, sem envio por WhatsApp.",
    ],
  },
  {
    key: "sales-prices",
    group: "sales",
    title: "Definir preços e adicionais",
    description:
      "Preencher a tabela real com serviços, unidades, regras e valores aprovados pelo André.",
    ownerLabel: "André",
    initialStatus: "todo",
    dependsOn: ["product-service"],
    checklist: [
      "Definir valor base e itens incluídos por serviço.",
      "Definir adicionais por verbas, período, cartões e reclamantes.",
      "Definir urgência, descontos, validade da proposta e situações de análise manual.",
      "Conferir a versão antes de ativar os valores reais.",
    ],
  },
  {
    key: "sales-offer",
    group: "sales",
    title: "Organizar a oferta e os argumentos comerciais",
    description:
      "Explicar o serviço de forma clara, sem promessas de resultado judicial.",
    ownerLabel: "André e Harmony",
    initialStatus: "todo",
    dependsOn: ["sales-prices", "product-service"],
    checklist: [
      "Escrever para quem é o serviço e qual problema resolve.",
      "Explicar entregas, prazo, responsabilidade técnica e formas de contratação.",
      "Preparar respostas às dúvidas mais comuns.",
    ],
  },
  {
    key: "sales-pipeline",
    group: "sales",
    title: "Definir o acompanhamento das oportunidades",
    description:
      "Organizar a passagem do primeiro contato até a proposta e a contratação.",
    ownerLabel: "André",
    initialStatus: "todo",
    checklist: [
      "Definir onde registrar contatos e origem das oportunidades.",
      "Combinar etapas: contato, entendimento, proposta, retorno e contratação.",
      "Definir quem faz o retorno e em quanto tempo.",
    ],
  },
  {
    key: "sales-payment-choice",
    group: "sales",
    title: "Escolher pagamento e confirmar o recebedor",
    description:
      "Decidir as formas de cobrança e a conta correta antes de habilitar valores reais.",
    ownerLabel: "André e Harmony",
    initialStatus: "todo",
    dependsOn: ["sales-prices", "product-policies"],
    checklist: [
      "Confirmar titular recebedor e emissão fiscal.",
      "Definir Pix, cartão ou boleto, sinal, saldo e clientes com contrato.",
      "Avaliar a plataforma de pagamento e suas condições.",
      "Guardar credenciais apenas pelo canal seguro aprovado.",
    ],
  },
  {
    key: "sales-payment-sandbox",
    group: "sales",
    title: "Testar pagamentos no ambiente de testes",
    description:
      "Ensaiar cobrança, confirmação e falhas antes de qualquer cobrança verdadeira.",
    ownerLabel: "Harmony",
    initialStatus: "todo",
    dependsOn: ["sales-payment-choice"],
    checklist: [
      "Usar a conta sandbox do cliente para os ensaios.",
      "Conferir confirmação, repetição de eventos e vinculação ao pedido.",
      "Testar saldo, cancelamento e liberação das entregas.",
      "Solicitar decisão específica antes de ligar a cobrança real.",
    ],
  },
  {
    key: "marketing-page",
    group: "marketing",
    title: "Criar a página de divulgação do produto",
    description:
      "Apresentar serviço, público, etapas, entregas e um caminho claro para começar.",
    ownerLabel: "Harmony",
    initialStatus: "todo",
    dependsOn: ["identity-system", "sales-offer", "brand-professional"],
    checklist: [
      "Definir texto principal, benefícios e chamada para ação.",
      "Explicar o funcionamento com exemplos totalmente fictícios.",
      "Incluir identificação profissional, dúvidas e condições aprovadas.",
      "Conferir a página no celular e no computador.",
    ],
  },
  {
    key: "marketing-channels",
    group: "marketing",
    title: "Escolher os canais de divulgação",
    description: "Começar com poucos canais que o André consiga acompanhar.",
    ownerLabel: "André e Harmony",
    initialStatus: "todo",
    dependsOn: ["brand-briefing"],
    checklist: [
      "Priorizar indicação, relacionamento com escritórios, conteúdo ou outros canais adequados.",
      "Definir responsáveis e uma frequência possível de manter.",
      "Avaliar orçamento e aprovação antes de contratar anúncios ou serviços.",
    ],
  },
  {
    key: "marketing-content",
    group: "marketing",
    title: "Preparar os primeiros conteúdos e materiais",
    description:
      "Explicar o serviço com peças úteis e uma identidade consistente.",
    ownerLabel: "André e Harmony",
    initialStatus: "todo",
    dependsOn: ["identity-materials", "marketing-channels"],
    checklist: [
      "Planejar apresentação curta, perguntas frequentes e conteúdos iniciais.",
      "Revisar os pontos técnicos com o André.",
      "Usar somente exemplos fictícios ou materiais com autorização específica.",
    ],
  },
  {
    key: "marketing-domain",
    group: "marketing",
    title: "Preparar domínio e contatos da marca",
    description:
      "Usar o endereço atual até a escolha definitiva e a autorização da compra.",
    ownerLabel: "André e Harmony",
    initialStatus: "todo",
    dependsOn: ["brand-name-choice"],
    checklist: [
      "Decidir domínio e titularidade com o cliente.",
      "Aprovar compra e configuração antes de executá-las.",
      "Configurar contatos da marca e conferir os endereços publicados.",
    ],
  },
  {
    key: "marketing-metrics",
    group: "marketing",
    title: "Definir o que acompanhar no lançamento",
    description:
      "Escolher poucos indicadores para aprender com a primeira divulgação.",
    ownerLabel: "André e Harmony",
    initialStatus: "todo",
    checklist: [
      "Acompanhar contatos, pedidos de orçamento, contratações e entregas no prazo.",
      "Definir como registrar a origem dos interessados.",
      "Avaliar consentimento e privacidade antes de ativar ferramentas de medição.",
    ],
  },
  {
    key: "launch-pilot",
    group: "launch",
    title: "Convidar advogados para uma validação acompanhada",
    description: "Ouvir um grupo pequeno antes de ampliar o lançamento.",
    ownerLabel: "André",
    initialStatus: "todo",
    dependsOn: ["product-demo"],
    checklist: [
      "Escolher quem participará e combinar o objetivo da conversa.",
      "Apresentar as duas visões com dados fictícios.",
      "Registrar onde surgem dúvidas e o que impede a contratação.",
    ],
  },
  {
    key: "launch-adjustments",
    group: "launch",
    title: "Organizar e concluir os ajustes da validação",
    description:
      "Transformar a devolutiva dos advogados em uma lista curta de prioridades.",
    ownerLabel: "André e Harmony",
    initialStatus: "todo",
    dependsOn: ["launch-pilot"],
    checklist: [
      "Separar correções necessárias de ideias para uma fase futura.",
      "Definir responsáveis e conferir cada ajuste prioritário.",
      "Revisitar a demonstração somente nos fluxos que mudaram.",
    ],
  },
  {
    key: "launch-final-check",
    group: "launch",
    title: "Conferir a operação antes de abrir ao público",
    description:
      "Reunir as decisões e os testes que faltam para sair da demonstração.",
    ownerLabel: "André e Harmony",
    initialStatus: "todo",
    dependsOn: [
      "launch-adjustments",
      "sales-payment-sandbox",
      "product-security",
      "product-policies",
      "marketing-page",
    ],
    checklist: [
      "Conferir marca, identificação, preços, calendário e textos reais aprovados.",
      "Testar uma jornada completa com dados e destinatários autorizados.",
      "Confirmar pagamentos, avisos, suporte e recuperação conforme as aprovações.",
      "Registrar a decisão de publicar; mover o card não ativa integrações nem autoriza cobrança.",
    ],
  },
  {
    key: "launch-release",
    group: "launch",
    title: "Planejar a data e a abertura do lançamento",
    description:
      "Combinar uma abertura que caiba na capacidade de atendimento do André.",
    ownerLabel: "André e Harmony",
    initialStatus: "todo",
    dependsOn: ["launch-final-check"],
    checklist: [
      "Escolher a data e quem acompanhará os primeiros pedidos.",
      "Conferir os materiais e links antes da divulgação autorizada.",
      "Começar com volume controlado e acompanhar as dúvidas.",
    ],
  },
  {
    key: "launch-followup",
    group: "launch",
    title: "Acompanhar os primeiros resultados",
    description:
      "Aprender com o uso real e organizar a próxima rodada de melhorias.",
    ownerLabel: "André e Harmony",
    initialStatus: "todo",
    dependsOn: ["launch-release"],
    checklist: [
      "Revisar dúvidas, propostas, contratações e prazos das primeiras semanas.",
      "Ouvir os clientes e registrar problemas concretos.",
      "Escolher as próximas melhorias sem abrir muitas frentes ao mesmo tempo.",
    ],
  },
];

export const launchTaskKeys = launchCatalog.map((task) => task.key);
