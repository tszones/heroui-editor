'use client';

import { Button, Dropdown, Label } from '@heroui/react';
import {
  ImageToolbar,
  useEditorMessages,
  useImageToolbar,
} from 'heroui-editor';
import {
  Ellipsis,
  ExternalLink,
  Maximize2,
  Minimize2,
  Palette,
  Trash2,
} from 'lucide-react';

function Menu() {
  const { can, image, openStyles, remove, setWidth } = useImageToolbar();
  const { blockStyles, image: labels } = useEditorMessages();
  const isWide = image.displayWidth === 100;
  return (
    <div className="flex gap-1">
      {can.width ? (
        <Button
          isIconOnly
          aria-label={isWide ? labels.originalSize : labels.textWidth}
          className="size-9 min-w-9 rounded-full bg-foreground text-background"
          onPress={() => setWidth(isWide ? undefined : 100)}
        >
          {isWide ? (
            <Minimize2 aria-hidden="true" className="size-4" />
          ) : (
            <Maximize2 aria-hidden="true" className="size-4" />
          )}
        </Button>
      ) : null}
      <Dropdown>
        <Button
          isIconOnly
          aria-label={labels.more}
          className="size-9 min-w-9 rounded-full bg-foreground text-background"
        >
          <Ellipsis aria-hidden="true" className="size-4" />
        </Button>
        <Dropdown.Popover data-editor-overlay="" placement="bottom end">
          <Dropdown.Menu aria-label={labels.more} className="min-w-48">
            <Dropdown.Item
              id="open"
              textValue={labels.openImage}
              href={image.src}
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalLink aria-hidden="true" className="size-4 text-muted" />
              <Label>{labels.openImage}</Label>
            </Dropdown.Item>
            {can.style ? (
              <Dropdown.Item
                id="style"
                textValue={blockStyles.open}
                onAction={openStyles}
              >
                <Palette aria-hidden="true" className="size-4 text-muted" />
                <Label>{blockStyles.open}</Label>
              </Dropdown.Item>
            ) : null}
            <Dropdown.Item
              id="remove"
              textValue={labels.remove}
              variant="danger"
              onAction={remove}
            >
              <Trash2 aria-hidden="true" className="size-4 text-danger" />
              <Label>{labels.remove}</Label>
            </Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown.Popover>
      </Dropdown>
    </div>
  );
}

/** Two round buttons on the picture itself. */
export function ImageCorner() {
  return (
    <ImageToolbar placement="inside" align="end">
      <Menu />
    </ImageToolbar>
  );
}
