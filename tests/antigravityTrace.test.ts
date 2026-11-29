import assert from "node:assert/strict";
import test from "node:test";
import { normalizeAntigravityTrace } from "../src/canvas/antigravityTrace.ts";
import { createTraceCursor } from "../src/canvas/traceCursor.ts";

const parse = (records: unknown[]) => normalizeAntigravityTrace(records.map(record => JSON.stringify(record)).join("\n"))
  .split("\n").filter(Boolean).map(line => JSON.parse(line));
const step = (index: number, step_type: string, state: string, extra: Record<string, unknown> = {}) =>
  ({ native: { event: "step_update", step_update: { conversation_id: "c1", step_index: index, state, step_type, ...extra } } });
const result = (extra: Record<string, unknown>) => ({ native: { event: "result", result: { conversation_id: "c1", ...extra } } });
const kinds = (rows: { native: { type: string; role?: string } }[]) => rows.map(row => `${row.native.type}:${row.native.role ?? "-"}`);
const command = { CommandLine: "opendirector project show" };

test("answer steps merge their deltas and a tool step becomes one row with its output", () => {
  const rows = parse([
    { native: { event: "init", conversation_id: "c1", init: { tools: ["run_command"] } } },
    step(0, "user_input", "DONE"),
    step(1, "agent_response", "ACTIVE", { text_delta: "Checking " }),
    step(1, "agent_response", "DONE", { text_delta: "the project." }),
    step(2, "tool", "ACTIVE", { tool_name: "run_command", tool_info: { name: "run_command", parameters: command } }),
    step(2, "tool", "DONE", { tool_name: "run_command", duration_seconds: 0.4, tool_info: { name: "run_command", parameters: command, output: "{}" } }),
    step(3, "agent_response", "DONE", { text_delta: "It has two nodes." }),
    result({ status: "SUCCESS", response: "It has two nodes." }),
  ]);
  assert.deepEqual(kinds(rows), ["text:assistant", "tool_use:-", "text:assistant"]);
  assert.equal(rows[0].native.part.text, "Checking the project.");
  assert.deepEqual(rows[1].native.part, { tool: "run_command", state: { status: "completed", input: command, output: "{}" } });
  assert.equal(rows[1].native.durationMs, 400);
  assert.equal(rows[2].native.part.text, "It has two nodes.");
});

test("a failed tool, a denied action and a failed result are visible", () => {
  const rows = parse([
    step(1, "tool", "ERROR", { tool_name: "run_command", tool_info: { name: "run_command", parameters: { CommandLine: "curl x" },
      error: { type: "TOOL_ERROR", message: "user denied permission" } } }),
    result({ status: "SUCCESS", response: "", denied_actions: [{ action: "command", display_name: "Bash" }] }),
    result({ status: "CANCELED", error: "turn canceled" }),
  ]);
  assert.deepEqual(kinds(rows), ["tool_use:-", "error:-", "error:-"]);
  assert.equal(rows[0].native.part.state.status, "failed");
  assert.equal(rows[0].native.part.state.output, "user denied permission");
  assert.equal(rows[1].native.part.text, "denied_actions: command(Bash)");
  assert.equal(rows[2].native.part.text, "turn canceled");
});

test("diagnostics stay as raw rows and malformed lines are skipped", () => {
  const rows = parse([{ native: { type: "diagnostic", stderr: "boom", exitCode: 1 } }]);
  assert.deepEqual(rows, [{ native: { type: "diagnostic", stderr: "boom", exitCode: 1 } }]);
  assert.equal(normalizeAntigravityTrace('{"native":\nnot json'), "");
});

test("the live trace cursor uses the antigravity projection", async () => {
  const lines = [step(1, "agent_response", "ACTIVE", { text_delta: "Hel" }), step(1, "agent_response", "DONE", { text_delta: "lo" })]
    .map(record => JSON.stringify(record)).join("\n") + "\n";
  const original = globalThis.fetch;
  globalThis.fetch = async () => new Response(lines, { headers: { "X-Trace-Running": "0", "X-Trace-Cursor": "1" } });
  try {
    const { snapshot } = await createTraceCursor("antigravity").read("/trace", {}, false);
    assert.deepEqual(snapshot.rows, [{ native: { type: "text", role: "assistant", part: { text: "Hello" } } }]);
  } finally {
    globalThis.fetch = original;
  }
});
