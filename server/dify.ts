import type { MessageAuthor } from "@shared/schema";

const DIFY_API_URL = process.env.DIFY_API_URL || "https://api.dify.ai/v1";

const AGENT_KEYS: Record<string, string | undefined> = {
  Amara: process.env.DIFY_API_KEY_AMARA,
  Analytics: process.env.DIFY_API_KEY_ANALYTICS,
  Product: process.env.DIFY_API_KEY_PRODUCT,
  Marketing: process.env.DIFY_API_KEY_MARKETING,
};

export interface DifyResponse {
  answer: string;
  conversation_id?: string;
  message_id?: string;
}

export async function callDifyAgent(
  agentName: MessageAuthor,
  query: string,
  conversationId?: string
): Promise<DifyResponse> {
  const apiKey = AGENT_KEYS[agentName];

  if (!apiKey) {
    return {
      answer: `[${agentName}] Agente não configurado. Por favor configure a API key DIFY_API_KEY_${agentName.toUpperCase()}.`,
    };
  }

  try {
    const response = await fetch(`${DIFY_API_URL}/chat-messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        inputs: {},
        query,
        response_mode: "blocking",
        conversation_id: conversationId || "",
        user: "henrique",
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`Dify API error for ${agentName}:`, response.status, errorText);
      return {
        answer: `[${agentName}] Erro ao contactar o agente. Tente novamente.`,
      };
    }

    const data = await response.json();
    return {
      answer: data.answer || "[Sem resposta]",
      conversation_id: data.conversation_id,
      message_id: data.message_id,
    };
  } catch (error) {
    console.error(`Dify API call failed for ${agentName}:`, error);
    return {
      answer: `[${agentName}] Erro de conexão com o agente.`,
    };
  }
}

export function buildAgentPrompt(
  agentName: MessageAuthor,
  context: string,
  meetingTitle: string,
  agenda: string | null
): string {
  const baseContext = `
Reunião: ${meetingTitle}
${agenda ? `Agenda: ${agenda}` : ""}

Contexto da discussão:
${context}

Responde de forma concisa seguindo este formato:
- Observações (máx 3 bullets)
- Hipóteses (máx 3)
- Ações sugeridas (máx 3)

Não inventes dados. Se faltar informação, indica "dados em falta".
Mantém as respostas curtas e focadas.
`;

  if (agentName === "Amara") {
    return `
Tu és a Amara, CEO/COO. O teu papel é sintetizar a discussão e tomar decisões.

${baseContext}

Após analisar as contribuições dos outros agentes, produz:
- Decisões (máx 3) - decisões concretas a implementar
- Tasks (máx 5) - tarefas específicas com responsável sugerido
- Nota para o Henrique (máx 6 linhas) - resumo executivo da discussão
`;
  }

  return baseContext;
}

export function isAgentConfigured(agentName: string): boolean {
  return !!AGENT_KEYS[agentName];
}

export function getConfiguredAgents(): { name: string; configured: boolean }[] {
  return Object.entries(AGENT_KEYS).map(([name, key]) => ({
    name,
    configured: !!key,
  }));
}

export function isDifyConfigured(): boolean {
  return Object.values(AGENT_KEYS).some((key) => !!key);
}
