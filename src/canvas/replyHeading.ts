/** "Model - CLI" line of an assistant reply heading, read the same way the Agent picker reads its rows. */
import type { AgentRuntime, ChatMessage, RuntimeInfo, RuntimeModel } from "../backend/chat.ts";
import type { Translate } from "../i18n/I18nProvider.tsx";

export type RuntimeCatalogs = Partial<Record<AgentRuntime, readonly RuntimeModel[]>>;

/**
 * Model: the turn's recorded model, by its catalog label when the catalog is loaded. A turn on the CLI
 * default names the catalog's default row, as the Agent picker does, else says "CLI default model"
 * without guessing. CLI: the picker's runtime label; the built-in runtime gets none, since the heading
 * already reads OpenDirector. Null when there is nothing to show.
 */
export function replyModelLine(
  message: Pick<ChatMessage, "runtime" | "model" | "modelIsCliDefault">,
  runtimes: readonly Pick<RuntimeInfo, "id" | "label">[],
  catalogs: RuntimeCatalogs,
  t: Translate,
): string | null {
  const runtime = message.runtime;
  const rows = runtime ? catalogs[runtime] : undefined;
  let model: string | null = null;
  if (message.modelIsCliDefault) {
    model = rows?.find((row) => row.isDefault)?.label ?? t("assistant.agent.cliDefault");
  } else if (message.model) {
    // DeepSeek model ids are internal; without its catalog the harness name stands in.
    model = rows?.find((row) => row.id === message.model)?.label ??
      (runtime === "deepseek" ? "DeepSeek Harness" : message.model);
  }
  const cli = runtime && runtime !== "default" ? runtimes.find((item) => item.id === runtime)?.label : undefined;
  if (!model) return null;
  if (!cli || cli === model) return model;
  return t("assistant.reply.modelRuntime", { model, runtime: cli });
}

/** Runtimes whose catalog the headings need: CLI-default turns (for the default's name) and DeepSeek. */
export function headingCatalogRuntimes(
  messages: readonly Pick<ChatMessage, "role" | "runtime" | "model" | "modelIsCliDefault">[],
): AgentRuntime[] {
  const needed = new Set<AgentRuntime>();
  for (const message of messages) {
    if (message.role !== "assistant" || !message.runtime || message.runtime === "default") continue;
    if (message.modelIsCliDefault || (message.runtime === "deepseek" && message.model)) needed.add(message.runtime);
  }
  return [...needed].sort();
}
