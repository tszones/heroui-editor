import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { useLexicalEditable } from '@lexical/react/useLexicalEditable';
import { useRef } from 'react';
import { ChecklistCheckboxVisual } from './checklist-checkbox-visual.tsx';
import { useChecklistMarkers } from './checklist-markers.ts';

/**
 * Portals real HeroUI Checkbox visuals over Lexical's checklist markers.
 * Lexical owns list item DOM and its checkbox role, so the editable surface
 * keeps the native ListItemNode behavior while the visual is a HeroUI control.
 */
export function ChecklistCheckboxLayer() {
  const [editor] = useLexicalComposerContext();
  const editable = useLexicalEditable();
  const layerRef = useRef<HTMLDivElement>(null);
  const { markers, hoveredId, focusedId } = useChecklistMarkers(
    editor,
    layerRef,
    editable
  );
  return (
    <div
      ref={layerRef}
      aria-hidden="true"
      inert
      className="pointer-events-none absolute inset-0 z-[1]"
      data-editor-checklist-layer
    >
      {markers.map((marker) => (
        <ChecklistCheckboxVisual
          key={marker.id}
          checked={marker.checked}
          disabled={!editable}
          focused={editable && focusedId === marker.id}
          hovered={editable && hoveredId === marker.id}
          left={marker.left}
          top={marker.top}
        />
      ))}
    </div>
  );
}
