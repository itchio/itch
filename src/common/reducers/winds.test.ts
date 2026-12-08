import { test } from "node:test";
import assert from "node:assert/strict";
import { actions } from "common/actions";
import windsReducer from "common/reducers/winds";
import { WindsState } from "common/types";

function openWinds(...names: string[]): WindsState {
  let state = windsReducer(undefined, { type: "", payload: {} });
  names.forEach((wind, i) => {
    state = windsReducer(
      state,
      actions.windOpened({
        wind,
        role: i === 0 ? "main" : "secondary",
        nativeId: i + 1,
        initialURL: "itch://library",
      })
    );
  });
  return state;
}

test("an action for a closed window doesn't reach the other windows", () => {
  let state = openWinds("root", "secondary-1");
  state = windsReducer(
    state,
    actions.windFocusChanged({ wind: "root", focused: true })
  );
  state = windsReducer(state, actions.windClosed({ wind: "secondary-1" }));

  const after = windsReducer(
    state,
    actions.windFocusChanged({ wind: "secondary-1", focused: false })
  );
  assert.equal(after.root.native.focused, true);
  assert.equal(after, state);
});

test("an action for a closed tab doesn't reach the other tabs", () => {
  let state = openWinds("root");
  const tab = Object.keys(state.root.tabInstances)[0];
  const before = state.root.tabInstances[tab];

  const after = windsReducer(
    state,
    actions.evolveTab({
      wind: "root",
      tab: "closed-tab",
      url: "https://itch.io/games",
      replace: false,
    })
  );
  assert.equal(after.root.tabInstances[tab], before);
  assert.equal(after, state);
});

test("closing a window twice leaves the state alone the second time", () => {
  let state = openWinds("root", "secondary-1");
  state = windsReducer(state, actions.windClosed({ wind: "secondary-1" }));
  const after = windsReducer(
    state,
    actions.windClosed({ wind: "secondary-1" })
  );
  assert.equal(after, state);
});

test("actions without a window still reach every window", () => {
  const winds = ["root", "secondary-1"];
  let state = openWinds(...winds);
  for (const wind of winds) {
    state = windsReducer(
      state,
      actions.tabOpened({ wind, tab: `extra-${wind}`, url: "itch://library" })
    );
    assert.equal(Object.keys(state[wind].tabInstances).length, 2);
  }

  const after = windsReducer(state, actions.loggedOut({}));
  for (const wind of winds) {
    assert.equal(Object.keys(after[wind].tabInstances).length, 1);
  }
});
