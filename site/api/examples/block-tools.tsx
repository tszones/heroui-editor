import {
  BlockChoice,
  type BlockChoiceOption,
  type BlockChoiceProps,
  BlockGrid,
  type BlockGridProps,
  type BlockHtmlProps,
  type BlockItemStart,
  type BlockParts,
  BlockTextButton,
  type BlockTextButtonProps,
  type BlockToolbarProps,
  type BlockViewProps,
  defineBlock,
  type FilePicker,
  ImageAction,
  type ImageActionProps,
  ImageAltField,
  ImageField,
  type ImageFieldProps,
  ImageSourceField,
  imageSource,
  useFilePicker,
} from 'heroui-editor/extend';
import { ChartColumn, List, Mic, Plus, Rows3 } from 'lucide-react';

type Photo = { src: string; alt: string };

// #region BlockItemStart
const start: BlockItemStart[] = [{ text: 'Pros' }, { text: 'Cons' }];
const point = defineBlock({
  type: 'shop-point',
  label: 'Point',
  icon: List,
  content: 'blocks',
  title: 'Heading',
  data: {},
  View: ({ children }) => <div>{children}</div>,
});
export const points = defineBlock({
  type: 'shop-points',
  label: 'Points',
  icon: Rows3,
  content: 'items',
  item: point,
  start,
  max: 4,
  data: {},
  View: ({ children }) => <div>{children}</div>,
});
// #endregion

// #region BlockTextButton
export const AddPoint = ({ addItem }: BlockToolbarProps<object>) => (
  <BlockTextButton label="Add point" icon={Plus} onPress={addItem} />
);
// #endregion

// #region BlockTextButtonProps
export const ChartAction = (props: Omit<BlockTextButtonProps, 'icon'>) => (
  <BlockTextButton icon={ChartColumn} {...props} />
);
// #endregion

// #region BlockGrid
export const SalesView = ({
  data,
  update,
}: BlockViewProps<{ cells: string[][] }>) => (
  <BlockGrid
    label="Sales"
    cells={data.cells}
    onChange={(cells) => update({ cells })}
  />
);
// #endregion

// #region BlockGridProps
export const SmallGrid = (props: BlockGridProps) => (
  <BlockGrid maxRows={12} maxColumns={2} {...props} />
);
// #endregion

// #region ImageField
export const PhotoView = ({ data, update }: BlockViewProps<Photo>) =>
  data.src ? (
    <img src={data.src} alt={data.alt} />
  ) : (
    <ImageField onDone={([src]) => update({ src })} />
  );
// #endregion

// #region ImageFieldProps
export const PhotoField = ({ onDone }: ImageFieldProps) => (
  <div className="max-w-sm">
    <ImageField onDone={onDone} />
  </div>
);
// #endregion

// #region ImageSourceField ImageAltField
export const PhotoToolbar = ({ data, update }: BlockToolbarProps<Photo>) => (
  <>
    <ImageSourceField value={data.src} onChange={(src) => update({ src })} />
    <ImageAltField value={data.alt} onChange={(alt) => update({ alt })} />
  </>
);
// #endregion

// #region ImageAction
export const AlbumToolbar = ({
  addItem,
  addItems,
}: BlockToolbarProps<object>) => (
  <ImageAction
    label="Add pictures"
    onDone={(list) => addItems(list.map((src) => ({ src })))}
    onPress={addItem}
  />
);
// #endregion

// #region ImageActionProps
export const AddCover = (props: Omit<ImageActionProps, 'label'>) => (
  <ImageAction label="Add cover" {...props} />
);
// #endregion

// #region imageSource
export const safePhoto = (address: string) =>
  imageSource(address) ?? '/placeholder.png';
// #endregion

// #region useFilePicker FilePicker
const wordFor = ({ status }: FilePicker) =>
  status === 'failed' ? 'Upload failed' : 'Choose a recording';
export function RecordingToolbar({
  update,
}: BlockToolbarProps<{ src: string }>) {
  const files = useFilePicker('audio/*', (src) => update({ src }));
  if (!files) return null;
  return (
    <BlockTextButton
      label={wordFor(files)}
      icon={Mic}
      isPending={files.status === 'busy'}
      onPress={files.pick}
    />
  );
}
// #endregion
