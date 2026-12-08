import { Watcher } from "common/util/watcher";
import { actions } from "common/actions";

export default function (watcher: Watcher) {
  watcher.on(actions.forceCloseGame, async (store, action) => {
    const { gameId, caveId } = action.payload;

    const { tasks } = store.getState().tasks;

    for (const taskId of Object.keys(tasks)) {
      const task = tasks[taskId];
      if (
        task.gameId === gameId &&
        task.name === "launch" &&
        (!caveId || task.caveId === caveId)
      ) {
        store.dispatch(actions.abortTask({ id: task.id }));
      }
    }
  });
}
