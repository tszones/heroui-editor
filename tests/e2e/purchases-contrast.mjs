export async function textContrast(page) {
  return page.evaluate(() => {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    const rgba = (color) => {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = color;
      context.fillRect(0, 0, 1, 1);
      return [...context.getImageData(0, 0, 1, 1).data];
    };
    const luminance = (rgb) =>
      rgb.slice(0, 3).reduce((sum, byte, i) => {
        const value = byte / 255;
        const linear =
          value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
        return sum + linear * [0.2126, 0.7152, 0.0722][i];
      }, 0);
    return [
      ...document.querySelectorAll(
        'main p, main dt, main dd, main [role="tab"]'
      ),
    ]
      .filter((element) => element.getClientRects().length > 0)
      .map((element) => {
        const foreground = rgba(getComputedStyle(element).color);
        let ancestor = element;
        let background = [0, 0, 0, 0];
        while (ancestor && background[3] !== 255) {
          background = rgba(getComputedStyle(ancestor).backgroundColor);
          ancestor = ancestor.parentElement;
        }
        const a = luminance(foreground);
        const b = luminance(background);
        return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      });
  });
}
