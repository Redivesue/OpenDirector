import type { ProjectSnapshot } from "../../../contracts/generated.ts";
import { itemSpec } from "../../../backend/creationClient.ts";
import type { WorkspaceRuntime } from "./runtimeTypes.ts";

export type FirstEdit = (
  ids: readonly string[],
  apply: (workspace: WorkspaceRuntime) => void,
  settled?: () => void,
) => boolean;

export function editVersions(snapshot: ProjectSnapshot, ids: readonly string[]) {
  if (!ids.length) return String(snapshot.eventCursor);
  const items = new Map(snapshot.canvasItems.map(item => [item.id, item]));
  const targets = new Set(ids);
  const editors = new Set<string>();
  const versions = new Map<string, number>();
  for (const id of targets) {
    const item = items.get(id);
    if (!item?.visible || item.locked) return;
    versions.set("item:" + id, item.revision);
    if (item.parentId) targets.add(item.parentId);
    if (item.binding.role === "editor") editors.add(item.binding.objectRef.id);
    if ("editors" in item) item.editors.forEach(editor => editors.add(editor.id));
    const spec = itemSpec(snapshot, item);
    if (!spec) continue;
    versions.set("spec:" + spec.id, spec.revision);
    for (const ref of snapshot.references) {
      if (ref.targetSpecId !== spec.id || !ref.active) continue;
      versions.set("reference:" + ref.id, ref.revision);
      if (ref.binding === "follow_current") {
        const source = items.get(ref.source.id);
        if (!source) return;
        versions.set("source:" + source.id, source.revision);
        const upstream = itemSpec(snapshot, source);
        if (upstream) versions.set("sourceSpec:" + upstream.id, upstream.revision);
      }
    }
  }
  for (const editor of snapshot.editorDocuments) {
    if (editors.has(editor.id)) versions.set("editor:" + editor.id, editor.revision);
  }
  return JSON.stringify([...versions].sort());
}
