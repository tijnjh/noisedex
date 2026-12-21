import { useEffect } from "react";

// safari 27.3 honors interactive-widget=resizes-content but still pans the visual
// viewport up on focus (webkit bug 332686), so the top of the shell scrolls out of
// view and empty space opens above the keyboard. older ios ignores the meta key
// entirely and only shrinks the visual viewport. either way, while a text field has
// focus, size the shell to the visual viewport and follow its pan (see style.css)
export function useKeyboardViewport() {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;

    const root = document.documentElement;

    const clear = () => {
      delete root.dataset.keyboardOpen;
      root.style.removeProperty("--visual-viewport-height");
      root.style.removeProperty("--visual-viewport-offset-top");
    };

    const update = () => {
      const focused = document.activeElement;
      const typing =
        focused instanceof HTMLInputElement ||
        focused instanceof HTMLTextAreaElement ||
        (focused instanceof HTMLElement && focused.isContentEditable);

      // pinch zoom shrinks the visual viewport too, but the shell should not follow it
      const keyboardOpen =
        typing &&
        viewport.scale === 1 &&
        (viewport.offsetTop > 0 || viewport.height < window.innerHeight - 50);

      if (!keyboardOpen) {
        clear();
        return;
      }

      root.dataset.keyboardOpen = "true";
      root.style.setProperty("--visual-viewport-height", `${viewport.height}px`);
      root.style.setProperty("--visual-viewport-offset-top", `${viewport.offsetTop}px`);
    };

    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    document.addEventListener("focusin", update);
    // focusout fires before activeElement settles, so recheck on the next frame
    const onFocusOut = () => requestAnimationFrame(update);
    document.addEventListener("focusout", onFocusOut);
    update();

    return () => {
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
      document.removeEventListener("focusin", update);
      document.removeEventListener("focusout", onFocusOut);
      clear();
    };
  }, []);
}
