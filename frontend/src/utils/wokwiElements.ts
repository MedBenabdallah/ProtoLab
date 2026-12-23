// Import `@wokwi/elements` so that all custom elements are registered in customElements registry
let elementsLoaded = false;

export async function initWokwiElements(): Promise<void> {
  if (elementsLoaded) return;
  try {
    await import('@wokwi/elements');
    elementsLoaded = true;
    console.log('[WokwiElements] All web components successfully loaded.');
  } catch (err) {
    console.error('[WokwiElements] Failed to load @wokwi/elements:', err);
  }
}
