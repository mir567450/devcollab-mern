import { useLayoutEffect } from 'react';

/**
 * The original app had one stylesheet per HTML page (home.css, chat.css, ...)
 * and several of them reuse the same class names. To keep every page looking
 * exactly the same in a single-page app, each page injects its own stylesheet
 * on mount and removes it on unmount.
 */
export default function usePageStyles(cssText) {
  useLayoutEffect(() => {
    const el = document.createElement('style');
    el.setAttribute('data-page-style', '');
    el.textContent = cssText;
    document.head.appendChild(el);
    return () => el.remove();
  }, [cssText]);
}
