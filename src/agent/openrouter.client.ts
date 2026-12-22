import {
  ensurePlanningActive,
} from "../utils/planning-timeout.js";
export interface OpenRouterToolCall {
  id: string;
  type: "function";
  function: {
    name: string;
    arguments: string;
  };
}

export interface OpenRouterAssistantMessage {
  role: "assistant";
  content: string | null;
  tool_calls?: OpenRouterToolCall[];
}

interface OpenRouterResponse {
  choices?: Array<{
    message?: OpenRouterAssistantMessage;
    finish_reason?: string;
  }>;
  error?: {
    message?: string;
  };
}

export async function requestOpenRouterCompletion(
  messages: Array<Record<string, unknown>>,
  tools: readonly unknown[],
  signal?: AbortSignal
): Promise<OpenRouterAssistantMessage>  {

  ensurePlanningActive(signal);

  const apiKey = process.env.OPENROUTER_API_KEY;
  const model = process.env.OPENROUTER_MODEL;

  if (!apiKey || !model) {
    throw new Error("OpenRouter configuration is missing.");
  }

  let response: Response;

  try {
    response = await fetch(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          messages,
          ...(tools.length > 0
            ? {
                tools,
                tool_choice: "auto",
                parallel_tool_calls: false,
              }
            : {}),

          temperature: 0.2,
          max_tokens: 1500,
        }),

        signal: signal
    ? AbortSignal.any([
        signal,
        AbortSignal.timeout(10000),
      ])
    : AbortSignal.timeout(10000),
        }
      );
  } catch {
     ensurePlanningActive(signal);

  throw new Error(
    "OpenRouter request timed out or failed."
  );
  }

  let data: OpenRouterResponse;

  try {
    data = await response.json() as OpenRouterResponse;
  } catch {
    throw new Error("OpenRouter returned an invalid response.");
  }

  if (!response.ok) {
    throw new Error(
      data.error?.message ?? "OpenRouter request failed."
    );
  }

  const message = data.choices?.[0]?.message;

  if (!message) {
    throw new Error("OpenRouter did not return an assistant message.");
  }

  ensurePlanningActive(signal)
  return message;
}