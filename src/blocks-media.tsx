import { HorizontalRuleNode } from '@lexical/react/LexicalHorizontalRuleNode';
import { ImagePlus, Minus } from 'lucide-react';
import type { ReactNode } from 'react';
import { BlockButton, type BlockKit } from './block-editor-parts.tsx';
import { useEditorMessages } from './editor-messages.tsx';
import {
  insertHorizontalRule,
  registerHorizontalRule,
} from './horizontal-rule.ts';
import { $insertDivider } from './horizontal-rule-insert.ts';
import { htmlWriters } from './html-writers.ts';
import { $exportImage } from './image-html.ts';
import { useImageInsertion } from './image-insert.tsx';
import { ImageNode, imageCaptionExtension } from './image-node.tsx';
import { registerImages } from './image-register.ts';
import type { ImageUploader } from './image-source.ts';
import { ImageTools } from './image-tools.tsx';
import { ImageUploadContext } from './image-upload-context.ts';
import { ImageUploads } from './image-uploads.tsx';
import { useEditorComposer } from './use-editor-instance.ts';

function DividerTools() {
  const { commands } = useEditorMessages();
  return (
    <BlockButton
      icon={Minus}
      label={commands.divider}
      onPress={insertHorizontalRule}
    />
  );
}

export const dividers: BlockKit = {
  name: 'dividers',
  nodes: [HorizontalRuleNode],
  register: (editor) => registerHorizontalRule(editor, $insertDivider),
  Tools: DividerTools,
  markdown: () =>
    import('./horizontal-rule-markdown.ts').then((all) => [
      all.horizontalRuleTransformer,
    ]),
};

function ImageButton() {
  const editor = useEditorComposer();
  const { commands } = useEditorMessages();
  const { openImage, imageDialog } = useImageInsertion(editor);
  return (
    <>
      <BlockButton
        icon={ImagePlus}
        label={commands.insertImage}
        onPress={() => openImage()}
      />
      {imageDialog}
    </>
  );
}

/** Files go to the host, and the selected image gets its toolbar. */
function ImageLayer() {
  return (
    <>
      <ImageUploads />
      <ImageTools />
    </>
  );
}

/** Images by address. */
export const images: BlockKit = {
  name: 'images',
  nodes: [ImageNode],
  extensions: [imageCaptionExtension],
  register: (editor) => {
    // Copied before anybody writes, an image keeps its caption and layout.
    htmlWriters.image = $exportImage;
    return registerImages(editor);
  },
  Tools: ImageButton,
  Layer: ImageLayer,
  markdown: () =>
    import('./image-markdown.ts').then((all) => {
      all.provideImageHtml();
      return [all.imageTransformer];
    }),
};

/** Images by address, by file, dropped or pasted. Stores files your way. */
export function imagesWithUpload(uploadImage: ImageUploader): BlockKit {
  return {
    ...images,
    Provider: ({ children }: { children: ReactNode }) => (
      <ImageUploadContext.Provider value={uploadImage}>
        {children}
      </ImageUploadContext.Provider>
    ),
  };
}
