/** localStorage key of the workspace layout chosen in this browser. */
export const LAYOUT_KEY = "elena-ai:workspace-layout";

/**
 * Inline script for the document head: marks <html data-layout="vertical">
 * before the first paint, so the page starts in the chosen layout instead of
 * switching after it loads. The `vertical:` / `horizontal:` variants in
 * globals.css key off this attribute.
 */
export const LAYOUT_SCRIPT = `try{if(localStorage.getItem(${JSON.stringify(LAYOUT_KEY)})==="vertical")document.documentElement.dataset.layout="vertical"}catch(e){}`;
