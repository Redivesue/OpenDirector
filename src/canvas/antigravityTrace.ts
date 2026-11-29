type ToolInfo = { name?: string; parameters?: unknown; output?: unknown; error?: { type?: string; message?: string } };
type StepUpdate = {
  step_index?: number;
  state?: string;
  step_type?: string;
  tool_name?: string;
  text_delta?: string;
  duration_seconds?: number;
  tool_info?: ToolInfo;
};
type DeniedAction = { action?: string; display_name?: string };
type Result = { status?: string; response?: string; error?: string; denied_actions?: DeniedAction[] };
type AntigravityEvent = { event?: string; step_update?: StepUpdate; result?: Result; type?: string };
type AntigravityRecord = { native?: AntigravityEvent; [key: string]: unknown };
type Part = { text?: string; tool?: string; state?: { status: string; input?: unknown; output?: unknown } };
type Row = {
  native: { type: string; role?: string; durationMs?: number; part: Part };
  [key: string]: unknown;
};

const durationMs = (seconds?: number) => seconds === undefined ? {} : { durationMs: Math.round(seconds * 1000) };

/**
 * `step_update` records share a `step_index` while a step streams, so each answer step
 * becomes one text row and each tool step one call row. The final `result` adds a row only
 * when the turn failed, including a SUCCESS result whose tools were denied and left no reply.
 */
export function createAntigravityTraceProjection() {
  const rows: (AntigravityRecord | Row)[] = [];
  const steps = new Map<number, number>();

  function upsert(index: number, row: Row) {
    const existing = steps.get(index);
    if (existing === undefined) steps.set(index, rows.push(row) - 1);
    else rows[existing] = row;
  }

  function append(lines: string[]) {
    for (const line of lines) {
      if (!line.trim()) continue;
      let record: AntigravityRecord;
      try { record = JSON.parse(line); } catch { continue; }
      const event = record?.native;
      if (!event || typeof event !== "object") continue;
      if (event.event === "init") continue;
      if (event.event === "step_update") {
        const step = event.step_update ?? {};
        const index = step.step_index;
        if (index === undefined) continue;
        if (step.step_type === "agent_response") {
          const position = steps.get(index);
          const previous = position === undefined ? "" : (rows[position] as Row).native.part.text ?? "";
          const text = previous + (step.text_delta ?? "");
          if (text.trim()) upsert(index, { native: { type: "text", role: "assistant", part: { text } } });
          continue;
        }
        if (step.step_type === "tool") {
          const info = step.tool_info ?? {};
          const status = step.state === "ERROR" ? "failed" : step.state === "DONE" ? "completed" : "in_progress";
          const output = info.error?.message ?? info.output;
          upsert(index, { native: { type: "tool_use", ...durationMs(step.duration_seconds), part: {
            tool: info.name ?? step.tool_name ?? "",
            state: { status, ...(info.parameters === undefined ? {} : { input: info.parameters }),
              ...(output === undefined ? {} : { output }) },
          } } });
        }
        // User input and checkpoint steps carry no content of their own.
        continue;
      }
      if (event.event === "result") {
        const result = event.result ?? {};
        if (result.status !== "SUCCESS") {
          rows.push({ native: { type: "error", part: { text: result.error || result.status || "ERROR" } } });
        } else if (!result.response?.trim() && result.denied_actions?.length) {
          // Native identifiers, not UI copy: the trace page shows what the CLI reported.
          const denied = result.denied_actions
            .map((item) => item.display_name ? `${item.action ?? ""}(${item.display_name})` : item.action)
            .filter(Boolean).join(", ");
          rows.push({ native: { type: "error", part: { text: `denied_actions: ${denied}` } } });
        }
        continue;
      }
      rows.push(record);
    }
  }
  return { rows, append };
}

export function normalizeAntigravityTrace(trace: string): string {
  const projection = createAntigravityTraceProjection();
  projection.append(trace.split("\n"));
  return projection.rows.map((row) => JSON.stringify(row)).join("\n");
}
