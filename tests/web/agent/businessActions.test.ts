import assert from "node:assert/strict";
import test from "node:test";
import type { ChatTool } from "../../../apps/web/src/backend/chat.ts";
import { activityProgress, toolLabel } from "../../../apps/web/src/features/assistant/assistantActivity.ts";
import { commandRows } from "../../../apps/web/src/features/assistant/commandRows.ts";
import { setActiveLocale } from "../../../apps/web/src/i18n/messages.ts";

const ID = "3f2b1c4d-0000-4000-8000-000000000001";
let sequence = 0;
const call = (command: string, input: Record<string, unknown> = {}, extra: Partial<ChatTool> = {}): ChatTool =>
  ({ id: `cli:${sequence += 1}`, name: `opendirector ${command}`, status: "complete", textOffset: 0, arguments: input, ...extra });
const write = (command: string, type: string, payload: object = {}, extra: Partial<ChatTool> = {}) =>
  call(command, { type, payload }, extra);
const label = (...calls: ChatTool[]) => {
  const rows = commandRows(calls.length > 1 ? calls.map((item) => ({ ...item, invocationId: "run" })) : calls);
  assert.equal(rows.length, 1);
  return toolLabel(rows[0]!);
};

test.beforeEach(() => setActiveLocale("zh-CN"));

const NAMED = `project show, project rename, skill list, skill show, skill read, skill exec, model list, model show,
  model availability, model local, voice list, voice create, voice delete, asset read, asset download, asset import,
  asset import-url, asset linked, asset write-text, asset update-metadata, asset delete, artifact publish,
  observation record, canvas text create, canvas text show, canvas text update, canvas text resize, canvas add-material,
  canvas optimize-prompt, canvas storyboard-preview, canvas storyboard-diff, canvas storyboard-place,
  canvas create-generation, canvas show, canvas move, canvas update, canvas layout-runs, canvas layout-pipelines,
  canvas hide, canvas materialize, canvas apply-version, canvas export-version, canvas configure, canvas attach-editor,
  canvas detach-editor, generation-spec create, generation-spec update, generation-spec restore,
  generation-spec set-prompt, reference add, reference update, reference restore, reference remove, result select,
  result reject, generation precheck, generation submit, job show, job wait, job cancel, job recover, receipt show,
  timeline create, timeline export, timeline import, motion skills, motion skill-read, motion scene, motion save-files,
  motion set-theme, motion upsert-clip, motion remove-clips, motion reorder-clip, motion patch-clips, motion patch-css,
  motion patch-script, motion inspect, motion render, audio transcribe, audio transcription-task, video create,
  video trim, video compress, video compression-task, video structure-reference, video structure-reference-task,
  video blockout, video blockout-task, group save-run-plan, group publish-run, group configure-assembly, group assemble,
  pipeline start, pipeline pause, pipeline resume, pipeline cancel, pipeline retry, pipeline adopt, history undo,
  history redo, creation batch, workshop run, ask-user, plan save, plan complete-step`.split(",").map((name) => name.trim());

test("every business command has a name in both languages", () => {
  for (const command of NAMED) {
    setActiveLocale("zh-CN");
    assert.match(label(call(command)), /^[一-鿿]+$/, command);
    setActiveLocale("en-US");
    assert.match(label(call(command)), /^[A-Z][A-Za-z ]+$/, command);
  }
});

test("a command without a name keeps its own", () => {
  assert.equal(label(write("scene plan", "scene.plan")), "opendirector scene plan");
  assert.equal(label(write("editor save", "editor.save", { document: { kind: "layers" } })), "opendirector editor save");
  assert.equal(label(call("constructor")), "opendirector constructor");
  assert.equal(label(call("query", { type: "scene.get" })), "opendirector query");
});

test("the action follows what the command did", () => {
  const item = (kind: string) => ({ item: { id: ID, kind, title: "Ship" } });
  const show = (revision: number) => ({ result: JSON.stringify({ changed: [{ objectType: "canvas_item", id: ID, revision }] }) });
  const read = (value: object) => label(call("query", { type: "object.get", objectId: ID }, { result: JSON.stringify(value) }));
  assert.equal(label(write("canvas create-generation", "canvas.createGeneration", item("video"))), "新建视频节点 · Ship");
  assert.equal(label(write("canvas create-generation", "canvas.createGeneration", item("text"))), "新建节点 · Ship");
  assert.equal(label(write("canvas show", "canvas.show", item("text"), show(1))), "新建文本 · Ship");
  assert.equal(label(write("canvas show", "canvas.show", item("text"), show(3))), "放回画布 · Ship");
  assert.equal(label(write("canvas update", "canvas.update", { itemId: ID, position: { x: 0, y: 0 } })), "移动节点");
  assert.equal(label(write("canvas update", "canvas.update", { itemId: ID, width: 400 })), "调整节点大小");
  assert.equal(label(write("canvas update", "canvas.update", { itemId: ID, locked: true })), "调整节点");
  assert.equal(label(write("editor save", "editor.save", { document: { kind: "motion" } })), "修改动效");
  assert.equal(label(write("editor create", "editor.create", { document: { kind: "timeline" } })), "新建时间线");
  assert.equal(label(call("motion save-files", { create: true, title: "Intro" })), "新建动效 · Intro");
  assert.equal(read({ id: ID, position: {} }), "查看节点");
  assert.equal(read({ id: ID, fingerprint: "sha256:0" }), "查看素材");
  assert.equal(read({ id: ID }), "查看项目内容");
});

test("direct calls use the same names as commands", () => {
  const direct = (name: string, input: Record<string, unknown>) =>
    label({ ...call("", input, { targetName: "Ship" }), name });
  assert.equal(direct("execute_command", { type: "generation.submit", payload: {} }), "提交生成 · Ship");
  assert.equal(direct("query", { type: "job.status", objectIds: [ID] }), "查看生成进度 · Ship");
  assert.equal(direct("execute_command", { type: "scene.plan", payload: {} }), "执行项目操作");
});

test("an object keeps the name saved with the call", () => {
  assert.equal(label(write("canvas hide", "canvas.hide", { itemId: ID }, { targetName: "Ship" })), "移出画布 · Ship");
  assert.equal(label(write("canvas hide", "canvas.hide", { itemId: ID }, { status: "failed", targetName: "Ship" })), "移出画布 · Ship");
  assert.equal(label(write("video trim", "video.trim", { sourceItemId: ID, name: "Cut.mp4" }, { targetName: "Clip.mp4" })), "裁剪视频 · Clip.mp4");
  assert.equal(label(write("canvas update", "canvas.update", { itemId: ID, title: "Finale" }, { targetName: "Opening" })), "重命名节点 · Finale");
});

test("several objects show only how many", () => {
  assert.equal(label(write("canvas move", "canvas.move", { items: [{}, {}, {}] })), "移动节点 · 3 个节点");
  assert.equal(label(call("job wait", { type: "job.status", objectIds: [ID, "b"] }, { targetName: "Ship" })), "等待生成 · 2 个任务");
  const hide = { type: "canvas.hide", payload: { itemId: ID } };
  assert.equal(label(write("creation batch", "creation.batch", { operations: [hide, hide] })), "移出画布 · 2 项修改");
  assert.equal(label(write("creation batch", "creation.batch", { operations: [hide, { type: "canvas.move" }] })), "批量修改 · 2 项修改");
  setActiveLocale("en-US");
  assert.equal(label(write("canvas move", "canvas.move", { items: [{}, {}] })), "Move node · 2 nodes");
});

test("a saved conversation shows only a name it already has", () => {
  assert.equal(label(write("generation submit", "generation.submit", { specId: ID })), "提交生成");
  assert.equal(label(write("canvas show", "canvas.show", { item: { id: ID, kind: "image", title: ID } })), "新建图片节点");
  assert.equal(label(write("generation-spec set-prompt", "generationSpec.setPrompt", { specId: ID, prompt: "A ship" })), "修改提示词");
  assert.equal(label(call("timeline export", { editorId: ID, path: "/tmp/cut.zip" })), "导出时间线");
  assert.equal(label(write("asset write-text", "asset.writeText", { name: "script.md", text: "Line" })), "保存文本 · script.md");
});

test("steps inside a command do not rename it", () => {
  const read = call("canvas text update", { type: "object.get", objectId: ID }, { targetName: "Outline" });
  const text = write("canvas text update", "asset.writeText", { name: "text.md", text: "Line" });
  const place = write("canvas text update", "canvas.materialize", { itemId: ID }, { targetName: "Outline" });
  for (const calls of [[read], [read, text], [read, text, place], [read, text, place, call("canvas text update", { type: "object.get" })]]) {
    assert.equal(label(...calls), "修改文本 · Outline");
  }
  assert.equal(label(call("canvas move", { type: "object.get", objectId: ID }, { targetName: "Ship" })), "移动节点 · Ship");
});

test("the progress line names the running command", () => {
  const tool = write("generation submit", "generation.submit", {}, { status: "running", targetName: "Ship" });
  const message = { id: "a", role: "assistant", text: "", status: "streaming", tools: [tool] } as unknown as Parameters<typeof activityProgress>[0];
  assert.equal(activityProgress(message, false), "正在执行：提交生成 · Ship");
});
