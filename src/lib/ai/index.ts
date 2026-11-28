import { env } from "../env";
import { IAIProvider } from "./types";
import { MockAIProvider } from "./mock-provider";
import { ExternalLLMProvider } from "./llm-provider";

let aiInstance: IAIProvider | null = null;

export function getAIProvider(): IAIProvider {
  if (aiInstance) return aiInstance;

  if (env.AI_PROVIDER !== "mock" && env.AI_API_KEY) {
    aiInstance = new ExternalLLMProvider(env.AI_API_KEY, env.AI_MODEL);
  } else {
    aiInstance = new MockAIProvider();
  }

  return aiInstance;
}

export * from "./types";
export * from "./mock-provider";
export * from "./llm-provider";
