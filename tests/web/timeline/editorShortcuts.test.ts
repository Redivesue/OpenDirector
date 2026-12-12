import assert from "node:assert/strict";
import test from "node:test";
import {
  dispatchEditorShortcut,
  isEditableShortcutTarget,
  isSpaceInteractiveTarget,
  type EditorShortcutEvent,
} from "../../../apps/web/src/features/editor-shared/useEditorShortcuts.ts";

function fakeEvent(
  overrides: Partial<EditorShortcutEvent>,
): EditorShortcutEvent & { prevented: boolean; stopped: boolean } {
  const state = {
    key: "",
    code: "",
    metaKey: false,
    ctrlKey: false,
    altKey: false,
    shiftKey: false,
    isComposing: false,
    target: null,
    prevented: false,
    stopped: false,
    preventDefault() {
      state.prevented = true;
    },
    stopPropagation() {
      state.stopped = true;
    },
    ...overrides,
  };
  return state;
}

test("editor shortcuts dispatch playback, stepping, editing, zoom, and undo/redo", () => {
  const calls: string[] = [];
  const handlers = {
    onTogglePlay: () => calls.push("play"),
    onStepFrame: (d: -1 | 1) => calls.push(`frame:${d}`),
    onStepSecond: (d: -1 | 1) => calls.push(`sec:${d}`),
    onJumpBoundary: (d: -1 | 1) => calls.push(`jump:${d}`),
    onSplit: () => calls.push("split"),
    onTrimLeft: () => calls.push("trimL"),
    onTrimRight: () => calls.push("trimR"),
    onDelete: () => calls.push("delete"),
    onUndo: () => calls.push("undo"),
    onRedo: () => calls.push("redo"),
    onZoomIn: () => calls.push("zoomIn"),
    onZoomOut: () => calls.push("zoomOut"),
    onZoomFit: () => calls.push("zoomFit"),
  };

  for (const ev of [
    fakeEvent({ key: " ", code: "Space" }),
    fakeEvent({ key: "ArrowRight" }),
    fakeEvent({ key: "ArrowLeft", shiftKey: true }),
    fakeEvent({ key: "ArrowRight", altKey: true }),
    fakeEvent({ key: "[" }),
    fakeEvent({ key: "b", metaKey: true }),
    fakeEvent({ key: "i" }),
    fakeEvent({ key: "o" }),
    fakeEvent({ key: "Backspace" }),
    fakeEvent({ key: "z", ctrlKey: true }),
    fakeEvent({ key: "z", metaKey: true, shiftKey: true }),
    fakeEvent({ key: "y", ctrlKey: true }),
    fakeEvent({ key: "+" }),
    fakeEvent({ key: "-" }),
    fakeEvent({ key: "0" }),
  ]) {
    assert.equal(dispatchEditorShortcut(ev, handlers), true);
    assert.equal(ev.prevented, true);
  }

  assert.deepEqual(calls, [
    "play",
    "frame:1",
    "sec:-1",
    "jump:1",
    "jump:-1",
    "split",
    "trimL",
    "trimR",
    "delete",
    "undo",
    "redo",
    "redo",
    "zoomIn",
    "zoomOut",
    "zoomFit",
  ]);
});

test("editor shortcuts ignore editable inputs and IME composition, while honoring Escape layering", () => {
  const calls: string[] = [];
  const inputTarget = {
    tagName: "INPUT",
    type: "text",
    closest: (selector: string) =>
      selector.includes("input") ? ({} as Element) : null,
  } as unknown as EventTarget;

  assert.equal(isEditableShortcutTarget(inputTarget), true);
  assert.equal(
    isEditableShortcutTarget({
      tagName: "INPUT",
      type: "file",
    } as unknown as EventTarget),
    false,
  );

  const spaceInInput = fakeEvent({ key: " ", target: inputTarget });
  assert.equal(
    dispatchEditorShortcut(spaceInInput, {
      onTogglePlay: () => calls.push("play"),
    }),
    false,
  );
  assert.equal(spaceInInput.prevented, false);

  const imeEvent = fakeEvent({ key: "i", isComposing: true });
  assert.equal(
    dispatchEditorShortcut(imeEvent, {
      onTrimLeft: () => calls.push("trimL"),
    }),
    false,
  );

  const escLocal = fakeEvent({ key: "Escape", target: inputTarget });
  assert.equal(
    dispatchEditorShortcut(escLocal, {
      onEscape: () => {
        calls.push("esc-local");
        return true;
      },
    }),
    true,
  );
  assert.equal(escLocal.prevented, true);
  assert.equal(escLocal.stopped, true);

  const escBubble = fakeEvent({ key: "Escape" });
  assert.equal(
    dispatchEditorShortcut(escBubble, {
      onEscape: () => false,
    }),
    false,
  );
  assert.equal(escBubble.stopped, false);
  assert.deepEqual(calls, ["esc-local"]);
});

test("Space preserves native activation on focused buttons and menuitems", () => {
  const calls: string[] = [];
  const buttonTarget = {
    tagName: "BUTTON",
    closest: (selector: string) =>
      selector.includes("button") ? ({} as Element) : null,
  } as unknown as EventTarget;
  const tracksTarget = {
    tagName: "DIV",
    closest: () => null,
  } as unknown as EventTarget;

  assert.equal(isSpaceInteractiveTarget(buttonTarget), true);
  assert.equal(isSpaceInteractiveTarget(tracksTarget), false);

  const spaceOnButton = fakeEvent({
    key: " ",
    code: "Space",
    target: buttonTarget,
  });
  assert.equal(
    dispatchEditorShortcut(spaceOnButton, {
      onTogglePlay: () => calls.push("play"),
    }),
    false,
  );
  assert.equal(spaceOnButton.prevented, false);

  const spaceOnTracks = fakeEvent({
    key: " ",
    code: "Space",
    target: tracksTarget,
  });
  assert.equal(
    dispatchEditorShortcut(spaceOnTracks, {
      onTogglePlay: () => calls.push("play"),
    }),
    true,
  );
  assert.equal(spaceOnTracks.prevented, true);
  assert.deepEqual(calls, ["play"]);
});
