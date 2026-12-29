import { chatDraftConflict, chatDraftDirty, settleChatDraft, waitChatDraft } from "../../../backend/chatDrafts.ts";
import { getEditingState, isHandoffLocked } from "../../../backend/editSession.ts";
import { getPendingRebase } from "./canvasConflictStore.ts";
import { workspaceInputPending } from "./editHandoff.ts";
import type { WorkspaceRuntime } from "./runtimeTypes.ts";

export async function saveBeforeNavigation(rt: WorkspaceRuntime) {
  const current = () => rt.historyRef.current.present;
  const projectId = current().id;
  const mode = getEditingState(projectId)?.mode;
  const failed = () => new Error(rt.t("canvas.workspace.error.switchSaveFailed"));
  const assertReady = () => {
    if (workspaceInputPending(rt) || isHandoffLocked(projectId)) {
      throw new Error(rt.t("canvas.workspace.error.switchPendingInput"));
    }
    if (current().id !== projectId || getEditingState(projectId)?.mode !== mode ||
        getPendingRebase()?.projectId === projectId) throw failed();
  };
  assertReady();
  if (mode === "preview") return;

  for (;;) {
    const snapshot = current();
    rt.invalidateScheduledAutosave();
    if (!(await rt.persist(snapshot))) throw failed();
    await waitChatDraft(projectId);
    assertReady();
    if (chatDraftDirty(projectId) || chatDraftConflict(projectId)) await settleChatDraft(projectId);
    assertReady();
    if (chatDraftDirty(projectId) || chatDraftConflict(projectId)) throw failed();
    if (current() === snapshot) return;
  }
}
