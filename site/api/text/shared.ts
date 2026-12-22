/** Fields that mean the same everywhere. A more exact key wins over `*`. */
export const en: Record<string, string> = {
  '*.className': 'Classes for the outer element.',
  '*.editor': 'The editor it belongs to.',
  '*.blockKey': 'Key of the block it belongs to.',
  '*.icon': 'Icon component.',
  '*.isActive': 'True while it applies to the selection.',
};

export const zh: Record<string, string> = {
  '*.className': '最外层元素的样式类。',
  '*.editor': '所属的编辑器实例。',
  '*.blockKey': '所属块的 key。',
  '*.icon': '图标组件。',
  '*.isActive': '当前选区已经是这一项时为 true。',
};

export const defaults: Record<string, string> = {
  '*.className': '',
};
