/** Only browsers have a document. (Kept free of react-native so the tests can load it.) */
export const WEB = typeof document !== 'undefined';
/** Running inside another page (a preview pane), where the camera, downloads and other websites are blocked. */
export const EMBEDDED = WEB && (() => { try { const w = globalThis as any; return w.self !== w.top || /claude/.test(w.location.hostname); } catch { return true; } })();
