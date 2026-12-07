import { test } from "node:test";
import assert from "node:assert/strict";
import { needsCrossOriginIsolation } from "common/util/cross-origin-isolation";

test("Godot 4.3+ export with threads needs isolation", () => {
  const html = `const GODOT_THREADS_ENABLED = true;
	const missing = Engine.getMissingFeatures({
		threads: GODOT_THREADS_ENABLED,
	});`;
  assert.equal(needsCrossOriginIsolation(html), true);
});

test("Godot 4.3+ export without threads does not", () => {
  const html = `const GODOT_THREADS_ENABLED = false;
	const missing = Engine.getMissingFeatures({
		threads: GODOT_THREADS_ENABLED,
	});`;
  assert.equal(needsCrossOriginIsolation(html), false);
});

test("Godot 4.0-4.2 export needs isolation", () => {
  const html = `const missing = Engine.getMissingFeatures();`;
  assert.equal(needsCrossOriginIsolation(html), true);
});

test("Godot 3 and other pages do not", () => {
  assert.equal(
    needsCrossOriginIsolation(`const GODOT_CONFIG = {}; engine.startGame();`),
    false
  );
  assert.equal(needsCrossOriginIsolation(`<canvas></canvas>`), false);
});
