import { useCallback, type KeyboardEvent } from "react";

export interface EditorShortcutEvent {
  key: string;
  code?: string;
  metaKey: boolean;
  ctrlKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
  isComposing?: boolean;
  target: EventTarget | null;
  preventDefault: () => void;
  stopPropagation: () => void;
}

export interface EditorShortcutHandlers {
  enabled?: boolean;
  onTogglePlay?: () => void;
  onStepFrame?: (delta: -1 | 1) => void;
  onStepSecond?: (delta: -1 | 1) => void;
  onJumpBoundary?: (direction: -1 | 1) => void;
  onSplit?: () => void;
  onTrimLeft?: () => void;
  onTrimRight?: () => void;
  onDelete?: () => void;
  onUndo?: () => void;
  onRedo?: () => void;
  onZoomIn?: () => void;
  onZoomOut?: () => void;
  onZoomFit?: () => void;
  onEscape?: () => boolean;
}

export function isEditableShortcutTarget(target: EventTarget | null): boolean {
  if (!target || typeof target !== "object") return false;
  const element = target as Partial<HTMLInputElement>;
  if (element.isContentEditable) return true;
  if (typeof element.closest === "function") {
    return Boolean(
      element.closest(
        'input:not([type="file"]),textarea,select,[contenteditable="true"],[contenteditable=""]',
      ),
    );
  }
  const tag =
    typeof element.tagName === "string" ? element.tagName.toLowerCase() : "";
  if (tag === "input") return element.type !== "file";
  return tag === "textarea" || tag === "select";
}

export function isSpaceInteractiveTarget(target: EventTarget | null): boolean {
  if (!target || typeof target !== "object") return false;
  const element = target as Partial<HTMLElement>;
  if (typeof element.closest === "function") {
    return Boolean(
      element.closest(
        'button,a[href],summary,[role="button"],[role="menuitem"]',
      ),
    );
  }
  const tag =
    typeof element.tagName === "string" ? element.tagName.toLowerCase() : "";
  return tag === "button" || tag === "a" || tag === "summary";
}

export function dispatchEditorShortcut(
  event: EditorShortcutEvent,
  handlers: EditorShortcutHandlers,
): boolean {
  if (handlers.enabled === false) return false;
  if (event.isComposing) return false;

  if (event.key === "Escape") {
    if (handlers.onEscape?.()) {
      event.preventDefault();
      event.stopPropagation();
      return true;
    }
    return false;
  }

  if (isEditableShortcutTarget(event.target)) return false;

  const mod = event.metaKey || event.ctrlKey;
  const lower = event.key.toLowerCase();

  if (mod) {
    if (lower === "z" && !event.altKey) {
      if (event.shiftKey) {
        if (!handlers.onRedo) return false;
        event.preventDefault();
        handlers.onRedo();
        return true;
      }
      if (!handlers.onUndo) return false;
      event.preventDefault();
      handlers.onUndo();
      return true;
    }
    if (lower === "y" && !event.altKey && !event.shiftKey && handlers.onRedo) {
      event.preventDefault();
      handlers.onRedo();
      return true;
    }
    if (lower === "b" && !event.altKey && !event.shiftKey && handlers.onSplit) {
      event.preventDefault();
      handlers.onSplit();
      return true;
    }
    return false;
  }

  if ((event.key === " " || event.code === "Space") && !event.altKey) {
    if (!handlers.onTogglePlay || isSpaceInteractiveTarget(event.target))
      return false;
    event.preventDefault();
    handlers.onTogglePlay();
    return true;
  }

  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    const dir: -1 | 1 = event.key === "ArrowLeft" ? -1 : 1;
    if (event.altKey && handlers.onJumpBoundary) {
      event.preventDefault();
      handlers.onJumpBoundary(dir);
      return true;
    }
    if (event.shiftKey && handlers.onStepSecond) {
      event.preventDefault();
      handlers.onStepSecond(dir);
      return true;
    }
    if (!event.altKey && !event.shiftKey && handlers.onStepFrame) {
      event.preventDefault();
      handlers.onStepFrame(dir);
      return true;
    }
    return false;
  }

  if (event.altKey) return false;

  if ((event.key === "[" || event.key === "]") && handlers.onJumpBoundary) {
    event.preventDefault();
    handlers.onJumpBoundary(event.key === "[" ? -1 : 1);
    return true;
  }

  if (
    (event.key === "Delete" || event.key === "Backspace") &&
    handlers.onDelete
  ) {
    event.preventDefault();
    handlers.onDelete();
    return true;
  }

  if (lower === "i" && !event.shiftKey && handlers.onTrimLeft) {
    event.preventDefault();
    handlers.onTrimLeft();
    return true;
  }

  if (lower === "o" && !event.shiftKey && handlers.onTrimRight) {
    event.preventDefault();
    handlers.onTrimRight();
    return true;
  }

  if ((event.key === "=" || event.key === "+") && handlers.onZoomIn) {
    event.preventDefault();
    handlers.onZoomIn();
    return true;
  }

  if (event.key === "-" && handlers.onZoomOut) {
    event.preventDefault();
    handlers.onZoomOut();
    return true;
  }

  if (event.key === "0" && !event.shiftKey && handlers.onZoomFit) {
    event.preventDefault();
    handlers.onZoomFit();
    return true;
  }

  return false;
}

export function useEditorShortcutKeyDown(handlers: EditorShortcutHandlers) {
  return useCallback(
    (event: KeyboardEvent<HTMLElement>) => {
      dispatchEditorShortcut(
        {
          key: event.key,
          code: event.code,
          metaKey: event.metaKey,
          ctrlKey: event.ctrlKey,
          altKey: event.altKey,
          shiftKey: event.shiftKey,
          isComposing: event.nativeEvent.isComposing,
          target: event.target,
          preventDefault: () => event.preventDefault(),
          stopPropagation: () => event.stopPropagation(),
        },
        handlers,
      );
    },
    [handlers],
  );
}
