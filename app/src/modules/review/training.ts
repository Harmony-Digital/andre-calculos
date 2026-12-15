import type { TrainingStep } from "@/modules/training/content";

const lessons: Record<string, [string, string, string, string, string]> = {
  "advogado-pedido": [
    "Novo pedido → Simular prazo e valor",
    "Use o número fictício sugerido e marque o tipo de cálculo, a origem e as verbas. Informe se o ponto precisa ser digitado. Para retornos, selecione a entrega ou o cálculo de terceiro e anexe o PDF.",
    "Registre o vencimento processual e quando quer receber. Use a intimação para conferir a data. Compare hoje com quatro dias úteis. Se faltar vaga, escolha uma alternativa ou peça análise.",
    "Use Adicionar processo para testar um lote. Edite e remova linhas antes de solicitar as propostas. Confira a previsão, o valor por processo, a soma e a última entrega.",
    "Cada processo ganha um pedido com proposta ou pendência de conferência.",
  ],
  "andre-orcamento": [
    "Visão geral → Conferência e Propostas abertas",
    "Em Configurações, confira capacidade diária, horário de corte, folga, piso, urgência por serviço e adicional da fila. Em Clientes, confira a condição contratual.",
    "Abra as pendências de origem ou prazo e justifique sua decisão. Para uma proposta aberta, use Ajustar orçamento antes do aceite. Consulte os valores anteriores no histórico.",
    "Confira o que o advogado vai receber e quando. Uma simulação não reserva a agenda. A disponibilidade volta a ser conferida no aceite.",
    "As novas condições aguardam uma decisão do advogado. A fila preserva os compromissos aceitos.",
  ],
  "advogado-contratacao": [
    "Aguardando você → Conferir proposta",
    "O advogado abre cada proposta, confere valores e prazo, marca o aceite e confirma. Se a agenda mudou, ele confere a nova versão.",
    "Ele envia o PDF do processo e anexa o comprovante Pix de demonstração. Pode usar os arquivos fictícios fornecidos pelo portal.",
    "O comprovante aguarda a baixa. Contrato com pagamento ao final e retorno coberto dispensam o sinal, mas ainda exigem o aceite e o documento.",
    "O pedido registra cada ação na linha do tempo.",
  ],
  "andre-fila": [
    "Visão geral → Conferência → Conferir Pix",
    "Antes do sinal, confira a proposta e o comprovante. O documento do processo permanece protegido. Nunca solicite transferência real para a demonstração.",
    "Informe quanto recebeu no total e confirme a baixa. Se faltar parte do sinal, o advogado envia outro comprovante.",
    "Após o aceite, o documento e a confirmação dos 50% ou a dispensa pelo contrato, confira o pedido no quadro.",
    "Iniciais e execuções têm filtros por verba. Impugnações permitem separar novos trabalhos de retornos.",
  ],
  "advogado-esclarecimentos": [
    "Aguardando você → Responder ao André",
    "O advogado abre a pendência e consulta a pergunta na linha do tempo.",
    "Escreve a informação solicitada e envia a resposta pela pasta.",
    "Confere o registro da resposta. Os prazos permanecem visíveis durante a espera.",
    "A resposta fica disponível para o André retomar o trabalho.",
  ],
  "andre-analise": [
    "Fila de trabalho → Iniciar análise",
    "Confira a data de hoje, o prazo interno em vermelho, a entrega e o vencimento do processo. Veja os alertas de atraso no próprio quadro.",
    "Abra o pedido e confira o PDF, o formato do ponto e as verbas. Em caso de dúvida, escolha Pedir esclarecimento.",
    "Confira a resposta e clique em Retomar o trabalho. Sinalize qualquer risco para os prazos já aceitos.",
    "O trabalho pode seguir para cálculo com o histórico preservado.",
  ],
  "advogado-acompanhamento": [
    "Processos → Em andamento",
    "A data de hoje aparece no topo. O cliente confere o vencimento do processo, quando desejou receber e a previsão em verde.",
    "Ele abre a pasta para conferir o estado e a linha do tempo.",
    "A seção Entregues compara a data efetiva ao prazo processual.",
    "Cada pedido apresenta sua situação e a próxima ação.",
  ],
  "andre-calculo": [
    "Pasta → Iniciar cálculo",
    "Confira as verbas e os documentos disponíveis e clique em Iniciar cálculo.",
    "O cálculo técnico ocorre no PJe-Calc. A demonstração usa arquivos fictícios e não executa o cálculo judicial.",
    "Se a pasta já tem um cálculo seu, consulte o PJC anterior. Quando terminar, clique em Enviar para revisão.",
    "A entrega aguarda a conferência do André.",
  ],
  "advogado-entrega": [
    "Meus processos → Entregues",
    "O cadeado informa se falta confirmar o sinal ou concluir a revisão.",
    "Após a entrega, o advogado visualiza ou baixa o cálculo e o parecer e baixa o PJC.",
    "Em Entregues, consulta a data de entrega e o vencimento processual.",
    "A pasta conserva os arquivos e as datas. A autorização de acesso é registrada.",
  ],
  "andre-entrega": [
    "Em revisão → Confirmar entrega",
    "Selecione o PDF do cálculo, o parecer e o PJC. Para conhecer o fluxo, mantenha os exemplos marcados.",
    "Revise os três arquivos e a assinatura. Marque a declaração de revisão e confirme a entrega.",
    "Consulte Acessos a arquivos para acompanhar as autorizações de visualização e de download.",
    "Na demonstração, o sinal confirmado ou a dispensa contratual basta após a revisão. Não é exigido o saldo.",
  ],
  "advogado-atualizacao": [
    "Entregues → Solicitar retorno",
    "O advogado abre a entrega original e escolhe Solicitar retorno. O número do processo vem preenchido.",
    "Indica se deseja atualizar, incluir ou retirar verba e informa os novos prazos. Anexa o PDF correspondente.",
    "Se o cálculo anterior for de terceiro, usa Novo pedido e escolhe Retorno de outro contador. Se houver dúvida, solicita conferência.",
    "A atualização é um novo pedido, com histórico e orçamento próprios.",
  ],
  "andre-atualizacao": [
    "Pedidos → Retorno ou Novo",
    "Diferencie retorno próprio e cálculo externo. Um cálculo externo é novo para você, mesmo quando o escritório já tem um cálculo.",
    "Verifique isenção ou tarifa pelo contrato do pedido original. Se faltar informação, confira o vínculo e a tarifa antes de emitir a proposta.",
    "Depois da liberação, abra a entrega original, consulte o PJC e revise as mudanças solicitadas antes de executar o trabalho.",
    "A nova entrega preserva a pasta e os arquivos anteriores.",
  ],
};
export function reviewLesson(step: TrainingStep): TrainingStep {
  const [where, one, two, three, result] = lessons[step.id];
  return {
    ...step,
    where,
    actions: [one, two, three],
    result,
    attention: undefined,
  };
}
