/**
 * The part of the window one can see, in the numbers `getBoundingClientRect`
 * gives. Not from `offsetTop`: while its keyboard is open, Safari on an iPhone
 * counts those numbers from the top of what one sees already.
 */
export function readVisibleWindow() {
  const view = window.visualViewport;
  const top = view ? view.pageTop - window.scrollY : 0;
  const left = view ? view.pageLeft - window.scrollX : 0;
  return {
    top,
    left,
    right: left + (view?.width ?? window.innerWidth),
    bottom: top + (view?.height ?? window.innerHeight),
  };
}
