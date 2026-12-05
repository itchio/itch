import classNames from "classnames";
import { Build, BuildState } from "common/butlerd/messages";
import { PushJob } from "common/types";
import React from "react";
import { T, _ } from "renderer/t";
import styles from "./BuildStatusTag.module.css";

interface Props {
  /** The build behind the row, if any. Synthetic in-flight rows have no build. */
  build?: Build;
  /** The matching push job from Redux (target+channel match), if any. */
  pushJob: PushJob | null;
}

const BuildStatusTag = ({ build, pushJob }: Props) => {
  if (pushJob) {
    if (pushJob.status === "pushing") {
      const pct = Math.round((pushJob.progress ?? 0) * 100);
      return (
        <span className={classNames(styles.tag, styles.pushing)}>
          {T(_("upload.status.pushing"))} · {pct}%
        </span>
      );
    }
    if (pushJob.status === "failed") {
      return (
        <span className={classNames(styles.tag, styles.failed)}>
          {T(_("upload.status.failed"))}
        </span>
      );
    }
    if (pushJob.status === "cancelled") {
      return (
        <span className={classNames(styles.tag, styles.cancelled)}>
          {T(_("upload.status.cancelled"))}
        </span>
      );
    }
    // status === "processing" falls through to the build-state branch
    // below if a build is attached, otherwise to the bare processing tag.
    if (!build) {
      return (
        <span className={classNames(styles.tag, styles.processing)}>
          {T(_("upload.status.processing"))}
        </span>
      );
    }
  }

  if (!build) {
    // No build, no push job — nothing to render.
    return null;
  }

  switch (build.state) {
    case BuildState.Completed: {
      const isHead = build.upload != null && build.upload.buildId === build.id;
      if (!isHead) {
        return (
          <span
            className={classNames(styles.tag, styles.inactive)}
            data-rh={JSON.stringify(_("upload.status.inactive_hint"))}
            data-rh-at="top"
          >
            {T(_("upload.status.inactive"))}
          </span>
        );
      }
      return (
        <span className={classNames(styles.tag, styles.live)}>
          {T(_("upload.status.live"))}
        </span>
      );
    }
    case BuildState.Failed:
      return (
        <span className={classNames(styles.tag, styles.failed)}>
          {T(_("upload.status.failed"))}
        </span>
      );
    case BuildState.Queued:
    case BuildState.Processing:
    case BuildState.Started:
    default:
      return (
        <span className={classNames(styles.tag, styles.processing)}>
          {T(_("upload.status.processing"))}
        </span>
      );
  }
};

export default React.memo(BuildStatusTag);
