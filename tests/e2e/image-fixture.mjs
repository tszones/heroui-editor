import {
  Editor,
  exportHtml,
  exportMarkdown,
  exportText,
  ImageAlignMenu,
  ImageDeleteButton,
  ImageToolbar,
  ImageWidthMenu,
  importHtml,
  importMarkdown,
  insertTable,
  useImageUploads,
} from 'heroui-editor';
import { zhCN } from 'heroui-editor/locales/zh-CN';
import { DocumentReader } from 'heroui-editor/reader';
import { ImageLightbox } from 'heroui-editor/reader/lightbox';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { figureImage } from '../../site/registry/image-figure.tsx';
import { sideImage } from '../../site/registry/image-side.tsx';
import '/styles.css';

// The flow describes the page before it loads: one entry per editor.
const {
  editors = [{}],
  dir = 'ltr',
  dark = false,
  reader = false,
} = window.fixture ?? {};

document.documentElement.dir = dir;
document.documentElement.classList.toggle('dark', dark);
document.documentElement.dataset.theme = dark ? 'dark' : 'light';

window.editors = [];
window.uploads = [];
window.documentIo = {
  exportHtml,
  exportMarkdown,
  exportText,
  importHtml,
  importMarkdown,
  insertTable,
};

const blockStyles = { image: [figureImage, sideImage] };

const uploadImage = (file, signal, progress) =>
  new Promise((resolve, reject) => {
    window.uploads.push({ name: file.name, signal, resolve, reject, progress });
  });

const ownToolbar = (props) =>
  React.createElement(
    ImageToolbar,
    { className: 'flex rounded-full bg-overlay p-1', ...props },
    React.createElement(ImageAlignMenu),
    React.createElement(ImageWidthMenu),
    React.createElement(ImageDeleteButton)
  );

/** Reads the uploads the way a list in an app does. */
function Uploads({ editor }) {
  window.uploadList = useImageUploads(editor);
  return null;
}

function App() {
  const [ready, setReady] = React.useState([]);
  return React.createElement(
    'main',
    { style: { padding: 'max(16px, 2vw)', display: 'grid', gap: 24 } },
    editors.map(({ state, upload, own, style, styled, zh, ...props }, index) =>
      React.createElement(
        'div',
        { key: index, style },
        reader
          ? React.createElement(DocumentReader, {
              document: state,
              lightbox: ImageLightbox,
              dir,
            })
          : React.createElement(Editor, {
              'aria-label': `Editor ${index + 1}`,
              locale: dir === 'rtl' ? 'ar' : zh ? 'zh-CN' : 'en',
              messages: zh ? zhCN : undefined,
              toolbar: false,
              defaultValue: state,
              uploadImage: upload ? uploadImage : undefined,
              ...(own && { imageToolbar: ownToolbar(own) }),
              blockStyles: styled ? blockStyles : undefined,
              onEditorReady: (editor) => {
                window.editors[index] = editor;
                if (upload) setReady((all) => [...all, editor]);
              },
              ...props,
            })
      )
    ),
    ready.map((editor) =>
      React.createElement(Uploads, { key: editor.getKey(), editor })
    )
  );
}

createRoot(document.getElementById('fixture')).render(React.createElement(App));
