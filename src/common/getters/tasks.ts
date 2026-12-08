import { Task, TasksState } from "common/types";
import { createSelector } from "reselect";

export const getRunningTasks = createSelector(
  (tasks: TasksState) => tasks.tasks,
  (tasks): Task[] => Object.values(tasks)
);

export function getActiveTask(tasks: TasksState): Task | undefined {
  return getRunningTasks(tasks)[0];
}
