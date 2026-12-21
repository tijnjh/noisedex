import { useEffect, useState } from "react";
import { useKeyboardHeight } from "./vendor/react-simplikit/useKeyboardHeight.ts";
import { useVisualViewport } from "./vendor/react-simplikit/useVisualViewport.ts";

// the measurement hooks are vendored verbatim from toss/react-simplikit
// (commit 2eac9e9, MIT, see vendor/react-simplikit/LICENSE); only their
// relative import paths were rewired to sit in one folder. this file is
// just the adapter that feeds their numbers into the shell sizing in
// style.css
//
// safari 27.3 honors interactive-widget=resizes-content but still pans the
// visual viewport up on focus (webkit bug 332686), so the top of the shell
// scrolls out of view and empty space opens above the keyboard. older ios
// ignores the meta key entirely and only shrinks the visual viewport.
// either way, while a text field has focus, size the shell to the visual
// viewport and follow its pan
export function useKeyboardViewport() {
  const { viewport } = useVisualViewport();
  const { keyboardHeight } = useKeyboardHeight();
  const [typing, setTyping] = useState(false);

  useEffect(() => {
    const update = () => {
      const focused = document.activeElement;
      setTyping(
        focused instanceof HTMLInputElement ||
          focused instanceof HTMLTextAreaElement ||
          (focused instanceof HTMLElement && focused.isContentEditable),
      );
    };
    document.addEventListener("focusin", update);
    // focusout fires before activeElement settles, so recheck on the next frame
    const onFocusOut = () => requestAnimationFrame(update);
    document.addEventListener("focusout", onFocusOut);
    update();
    return () => {
      document.removeEventListener("focusin", update);
      document.removeEventListener("focusout", onFocusOut);
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;

    // pinch zoom shrinks the visual viewport too, but the shell should not follow it
    const keyboardOpen =
      typing &&
      viewport != null &&
      viewport.scale === 1 &&
      (viewport.offsetTop > 0 || keyboardHeight > 0);

    if (!keyboardOpen) {
      delete root.dataset.keyboardOpen;
      root.style.removeProperty("--visual-viewport-height");
      root.style.removeProperty("--visual-viewport-offset-top");
      return;
    }

    root.dataset.keyboardOpen = "true";
    root.style.setProperty("--visual-viewport-height", `${Math.round(viewport.height)}px`);
    root.style.setProperty(
      "--visual-viewport-offset-top",
      `${Math.round(viewport.offsetTop)}px`,
    );
  }, [typing, viewport, keyboardHeight]);
}
