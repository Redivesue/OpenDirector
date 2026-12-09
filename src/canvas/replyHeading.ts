import type { AgentRuntime, ChatMessage, RuntimeInfo, RuntimeModel } from "../backend/chat.ts";
import type { Translate } from "../i18n/I18nProvider.tsx";

export type RuntimeCatalogs = Partial<Record<AgentRuntime, readonly RuntimeModel[]>>;

export function replyModelLine(
  message: Pick<ChatMessage, "runtime" | "model" | "modelIsCliDefault" | "reportedModel" | "status">,
  runtimes: readonly Pick<RuntimeInfo, "id" | "label">[],
  catalogs: RuntimeCatalogs,
  t: Translate,
): string | null {
  const runtime = message.runtime;
  const rows = runtime ? catalogs[runtime] : undefined;
  const named = (id: string) => rows?.find((row) => row.id === id)?.label ??
    (runtime === "deepseek" ? "DeepSeek Harness" : id);
  let model: string | null = null;
  if (message.modelIsCliDefault) {
    // The catalog default is today's; only a running turn can borrow it.
    if (message.reportedModel) model = named(message.reportedModel);
    else if (message.status === "streaming") model = rows?.find((row) => row.isDefault)?.label ?? null;
    model ??= t("assistant.agent.cliDefault");
  } else if (message.model) {
    model = named(message.model);
  }
  const cli = runtime && runtime !== "default" ? runtimes.find((item) => item.id === runtime)?.label : undefined;
  if (!model) return null;
  if (!cli || cli === model) return model;
  return t("assistant.reply.modelRuntime", { model, runtime: cli });
}

export function headingCatalogRuntimes(
  messages: readonly Pick<ChatMessage, "role" | "runtime" | "model" | "modelIsCliDefault" | "reportedModel" | "status">[],
): AgentRuntime[] {
  const needed = new Set<AgentRuntime>();
  for (const message of messages) {
    if (message.role !== "assistant" || !message.runtime || message.runtime === "default") continue;
    const cliDefault = message.modelIsCliDefault && (message.reportedModel || message.status === "streaming");
    if (cliDefault || (message.runtime === "deepseek" && message.model)) needed.add(message.runtime);
  }
  return [...needed].sort();
}
