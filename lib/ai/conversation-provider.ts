import { env } from "@/lib/config/env";
import { anthropicConversationProvider } from "./anthropic-provider";

export type ConversationMessage = {
  role: "user" | "assistant";
  content: string;
};

export type ConversationProviderInput = {
  system: string;
  messages: ConversationMessage[];
  outputSchema?: Record<string, unknown>;
};

export type ConversationProviderResult =
  | { kind: "success"; reply: string }
  | {
      kind: "failure";
      reason:
        | "request_failed"
        | "upstream_error"
        | "invalid_response"
        | "response_limit"
        | "refused"
        | "empty_response";
      status?: number;
    };

export type ConversationProvider = {
  generateReply: (
    input: ConversationProviderInput,
  ) => Promise<ConversationProviderResult>;
};

export const isConversationInputWithinLimit = ({
  system,
  messages,
}: ConversationProviderInput) =>
  system.length +
    messages.reduce((total, message) => total + message.content.length, 0) <=
  env.MAX_MODEL_INPUT_CHARACTERS;

export const conversationProvider: ConversationProvider =
  anthropicConversationProvider;
