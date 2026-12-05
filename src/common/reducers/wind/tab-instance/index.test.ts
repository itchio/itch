import { test } from "node:test";
import assert from "node:assert/strict";
import { actions } from "common/actions";
import tabReducer, { trimHistory } from "common/reducers/wind/tab-instance";
import tabInstancesReducer from "common/reducers/wind/tab-instances";
import { TabInstance } from "common/types";

const wind = "root";
const tab = "tab";

function makeTab(pages: number, currentIndex = pages - 1): TabInstance {
  const history = [];
  for (let i = 0; i < pages; i++) {
    history.push({ url: `itch://collections/${i}` });
  }
  return tabReducer({ history, currentIndex, sequence: 0 }, null);
}

function evolve(ti: TabInstance, url: string, replace: boolean) {
  return tabReducer(ti, actions.evolveTab({ wind, tab, url, replace }));
}

test("a redirected load takes over the entry without its resource", () => {
  let ti = makeTab(2);
  ti = tabReducer(
    ti,
    actions.evolveTab({
      wind,
      tab,
      url: "https://leafo.itch.io/x-moon",
      resource: "games/3",
      label: "X-Moon",
      replace: false,
    })
  );
  ti = tabReducer(
    ti,
    actions.evolveTab({
      wind,
      tab,
      url: "https://itch.io/login",
      label: "Log in",
      replace: true,
      fromWebContents: true,
    })
  );
  assert.equal(ti.history.length, 3);
  assert.equal(ti.currentIndex, 2);
  assert.deepEqual(ti.history[2], {
    url: "https://itch.io/login",
    resource: undefined,
    label: "Log in",
  });
});

test("a load that lands on the same url keeps the entry's resource", () => {
  let ti = makeTab(1);
  ti = tabReducer(
    ti,
    actions.evolveTab({
      wind,
      tab,
      url: "https://leafo.itch.io/x-moon",
      resource: "games/3",
      replace: false,
    })
  );
  ti = tabReducer(
    ti,
    actions.evolveTab({
      wind,
      tab,
      url: "https://leafo.itch.io/x-moon",
      replace: true,
      fromWebContents: true,
    })
  );
  assert.equal(ti.history[ti.currentIndex].resource, "games/3");
});

function goTo(ti: TabInstance, index: number) {
  return tabReducer(
    ti,
    actions.tabWentToIndex({ wind, tab, index, oldIndex: ti.currentIndex })
  );
}

function urls(ti: TabInstance) {
  return ti.history.map((page) => page.url);
}

test("trimHistory leaves short histories alone", () => {
  const ti = makeTab(50);
  assert.equal(trimHistory(ti), ti);
});

test("trimHistory drops the oldest pages", () => {
  const ti = trimHistory(makeTab(53));
  assert.equal(ti.history.length, 50);
  assert.equal(ti.history[0].url, "itch://collections/3");
  assert.equal(ti.currentIndex, 49);
  assert.equal(ti.history[ti.currentIndex].url, "itch://collections/52");
});

test("trimHistory never drops the current page", () => {
  const ti = trimHistory(makeTab(60, 2));
  assert.equal(ti.history.length, 50);
  assert.equal(ti.history[ti.currentIndex].url, "itch://collections/2");
});

test("the 51st page keeps the back history", () => {
  let ti = makeTab(50);
  ti = evolve(ti, "itch://collections/new", false);
  assert.equal(ti.history.length, 50);
  assert.equal(ti.currentIndex, 49);
  assert.equal(ti.history[49].url, "itch://collections/new");
  assert.equal(ti.history[48].url, "itch://collections/49");
  assert.equal(ti.status?.canGoBack, true);
});

test("visit changes on push and back/forward, not on replace", () => {
  let ti = makeTab(50);
  const visits = [ti.visit ?? 0];

  // history is full, so currentIndex stays the same here
  ti = evolve(ti, "itch://collections/new", false);
  visits.push(ti.visit ?? 0);
  ti = goTo(ti, 48);
  visits.push(ti.visit ?? 0);
  ti = goTo(ti, 49);
  visits.push(ti.visit ?? 0);
  assert.equal(new Set(visits).size, visits.length);

  const before = ti.visit;
  ti = evolve(ti, "itch://collections/new?sortBy=title", true);
  assert.equal(ti.visit, before);
});

test("going back hands out the saved scroll position", () => {
  let ti = makeTab(1);
  ti = tabReducer(
    ti,
    actions.tabPageUpdate({ wind, tab, page: { scrollTop: 400 } })
  );
  ti = evolve(ti, "itch://collections/1", false);
  assert.equal(ti.history[1].restoredScrollTop, undefined);
  ti = goTo(ti, 0);
  assert.equal(ti.history[0].restoredScrollTop, 400);
});

test("replacing the url forgets the scroll positions", () => {
  let ti = makeTab(2);
  ti = tabReducer(
    ti,
    actions.tabPageUpdate({ wind, tab, page: { scrollTop: 400, label: "hi" } })
  );
  ti = goTo(ti, 0);
  ti = goTo(ti, 1);
  assert.equal(ti.history[1].restoredScrollTop, 400);

  // same url: nothing to forget
  ti = evolve(ti, "itch://collections/1", false);
  assert.equal(ti.history[1].restoredScrollTop, 400);
  assert.deepEqual(urls(ti), ["itch://collections/0", "itch://collections/1"]);

  ti = evolve(ti, "itch://collections", true);
  assert.equal(ti.history[1].url, "itch://collections");
  assert.equal(ti.history[1].restoredScrollTop, undefined);
  assert.equal(ti.history[1].scrollTop, undefined);
  assert.equal(ti.history[1].label, "hi");
});

test("restored tabs don't carry a restored scroll position", () => {
  const state = tabInstancesReducer(
    {},
    actions.tabsRestored({
      wind,
      snapshot: {
        current: tab,
        items: [
          {
            id: tab,
            currentIndex: 0,
            history: [
              {
                url: "itch://library/installed",
                scrollTop: 300,
                restoredScrollTop: 1500,
              },
            ],
          },
        ],
      },
    })
  );
  const page = state[tab].history[0];
  assert.equal(page.scrollTop, 300);
  assert.equal(page.restoredScrollTop, undefined);
});
