let locks = 0;
let originalOverflow = '';

/**
 * Stops the page behind a dialog, panel or drawer from scrolling. Counted, so overlays can
 * open and close in any order: the page scrolls again only when the last one is gone. (Each
 * overlay saving and restoring `overflow` by itself left the page locked when a panel closed
 * while a dialog it opened was still on screen.) Returns the release function.
 */
export function lockBodyScroll(): () => void {
  if (locks === 0) {
    originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  locks += 1;

  let released = false;
  return () => {
    if (released) return;
    released = true;
    locks -= 1;
    if (locks === 0) document.body.style.overflow = originalOverflow;
  };
}
