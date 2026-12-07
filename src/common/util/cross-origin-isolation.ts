/**
 * Whether an HTML game's index page shows that it needs cross-origin
 * isolation, which gates SharedArrayBuffer and so WebAssembly threads.
 *
 * Godot 4.0 to 4.2 web exports always use threads, and their page calls
 * Engine.getMissingFeatures() without arguments. Godot 4.3+ pages declare
 * GODOT_THREADS_ENABLED.
 */
export function needsCrossOriginIsolation(indexHtml: string): boolean {
  return (
    /\bGODOT_THREADS_ENABLED\s*=\s*true\b/.test(indexHtml) ||
    /\bEngine\.getMissingFeatures\(\s*\)/.test(indexHtml)
  );
}
