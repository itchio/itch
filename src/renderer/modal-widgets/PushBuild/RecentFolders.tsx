import { actions } from "common/actions";
import { RecentPushFolder } from "common/types";
import React from "react";
import IconButton from "renderer/basics/IconButton";
import TimeAgo from "renderer/basics/TimeAgo";
import { useAppDispatch, useAppSelector } from "renderer/hooks/redux";
import { T, _ } from "renderer/t";
import classNames from "classnames";
import shared from "renderer/shared.module.css";
import styles from "./RecentFolders.module.css";

interface Props {
  selectedPath: string | null;
  onPick: (path: string) => void;
}

const noFolders: RecentPushFolder[] = [];

const RecentFolders = ({ selectedPath, onPick }: Props) => {
  const dispatch = useAppDispatch();
  const recentPushFolders = useAppSelector(
    (rs) => rs.preferences.recentPushFolders ?? noFolders
  );
  if (recentPushFolders.length === 0) {
    return null;
  }

  return (
    <div className={styles.recent}>
      <div className={styles.header}>
        <div className={styles.title}>{T(_("upload.recent_folders"))}</div>
        <IconButton
          className={styles.clear}
          icon="delete"
          hint={_("upload.recent_folders.clear")}
          onClick={() =>
            dispatch(actions.updatePreferences({ recentPushFolders: [] }))
          }
        />
      </div>
      <div className={styles.list}>
        {recentPushFolders.map((f) => (
          <button
            key={f.path}
            type="button"
            className={classNames(
              shared.resetButton,
              styles.row,
              selectedPath === f.path && styles.active
            )}
            aria-pressed={selectedPath === f.path}
            onClick={() => onPick(f.path)}
          >
            <div className={classNames(shared.singleLine, styles.path)}>
              {f.path}
            </div>
            <div className={styles.when}>
              <TimeAgo date={new Date(f.lastUsedAt)} />
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

export default RecentFolders;
