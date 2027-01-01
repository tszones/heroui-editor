import type { SerializedEditorState } from 'lexical';

declare global {
  interface Window {
    scene: {
      markdown: () => string;
      state: SerializedEditorState | null;
      touches: TouchEvent[];
    };
  }
}

export function initializeScene() {
  window.scene = { markdown: () => '', state: null, touches: [] };
}

function recordTouch(event: { nativeEvent: TouchEvent }) {
  window.scene.touches.push(event.nativeEvent);
}

export const touchHandlers = {
  onTouchStart: recordTouch,
  onTouchMove: recordTouch,
  onTouchEnd: recordTouch,
  onTouchCancel: recordTouch,
};
