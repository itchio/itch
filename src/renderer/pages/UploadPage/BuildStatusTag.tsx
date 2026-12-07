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

type Status =
  | "pushing"
  | "processing"
  | "failed"
  | "cancelled"
  | "inactive"
  | "live";

const labels = {
  pushing: _("upload.status.pushing"),
  processing: _("upload.status.processing"),
  failed: _("upload.status.failed"),
  cancelled: _("upload.status.cancelled"),
  inactive: _("upload.status.inactive"),
  live: _("upload.status.live"),
};

const statusFor = (build?: Build, pushJob?: PushJob | null): Status | null => {
  // a push job that has reached "processing" defers to its build's state
  if (pushJob && pushJob.status !== "processing") {
    return pushJob.status;
  }
  if (!build) {
    return pushJob ? "processing" : null;
  }

  switch (build.state) {
    case BuildState.Completed: {
      const isHead = build.upload != null && build.upload.buildId === build.id;
      return isHead ? "live" : "inactive";
    }
    case BuildState.Failed:
      return "failed";
    default:
      return "processing";
  }
};

const BuildStatusTag = ({ build, pushJob }: Props) => {
  const status = statusFor(build, pushJob);
  if (!status) {
    return null;
  }

  return (
    <span
      className={classNames(styles.tag, styles[status])}
      data-rh={
        status === "inactive"
          ? JSON.stringify(_("upload.status.inactive_hint"))
          : undefined
      }
      data-rh-at={status === "inactive" ? "top" : undefined}
    >
      {T(labels[status])}
      {status === "pushing"
        ? ` · ${Math.round((pushJob?.progress ?? 0) * 100)}%`
        : null}
    </span>
  );
};

export default React.memo(BuildStatusTag);
