import { Editor } from 'heroui-editor';
import { readLocalImage } from '../examples/images.tsx';
import { useMessages } from '../i18n/provider.tsx';
import { answer } from './in-page-server.ts';

export default function ImagesDemo() {
  const { images } = useMessages().recipeDemo;
  return (
    <Editor
      aria-label={images.post}
      placeholder={images.placeholder}
      className="h-96"
      uploadImage={(file, signal) => answer(() => readLocalImage(file, signal))}
    />
  );
}
