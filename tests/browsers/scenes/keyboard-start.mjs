export const text = 'textbox Document';
export const plain = 'textarea Plain text';
export const only = (browser) => !browser.touch;
// Safari leaves buttons out of the Tab order unless its owner turns that on.
export const skip = (browser) =>
  browser.apple ? 'WebKit 默认不让 Tab 停在按钮上' : undefined;

export const start = (t, markdown, props) =>
  t.open({ markdown, props: { blockHandle: false, ...props } });
