import { DownloadsState } from "common/types";

import { createSelector } from "reselect";
import { Download } from "common/butlerd/messages";

// keyed on items so progress updates don't rebuild the lists
const getItems = (downloads: DownloadsState) => downloads.items;

export const getPendingDownloads = createSelector(
  getItems,
  (items): Download[] => {
    const pending = Object.values(items).filter((i) => !i.finishedAt);
    return pending.sort((a, b) => a.position - b.position);
  }
);

export function getActiveDownload(
  downloads: DownloadsState
): Download | undefined {
  return getPendingDownloads(downloads)[0];
}

export const getFinishedDownloads = createSelector(
  getItems,
  (items): Download[] => {
    const finished = Object.values(items).filter((i) => !!i.finishedAt);
    // most recently finished first
    return finished.sort((a, b) => {
      const fa = a.finishedAt ?? "";
      const fb = b.finishedAt ?? "";
      return fa < fb ? 1 : fa > fb ? -1 : 0;
    });
  }
);

export function getPendingForGame(
  downloads: DownloadsState,
  gameId: number
): Download[] {
  return getPendingDownloads(downloads).filter(
    (i) => i.game && +i.game.id === +gameId
  );
}
