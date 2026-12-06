import { actions } from "common/actions";
import { PushJob } from "common/types";
import React from "react";
import { useAppDispatch } from "renderer/hooks/redux";
import { T, _ } from "renderer/t";
import expanded from "renderer/pages/UploadPage/BuildRow/ExpandedDetails.module.css";
import styles from "renderer/pages/UploadPage/BuildRow/PushError.module.css";

const PushError = ({ job }: { job: PushJob }) => {
  const dispatch = useAppDispatch();

  const handleDismiss = (ev: React.MouseEvent) => {
    ev.stopPropagation();
    dispatch(actions.dismissPushJob({ jobId: job.id }));
  };

  const labelKey =
    job.status === "cancelled"
      ? "upload.expanded.cancelled"
      : "upload.expanded.error";
  return (
    <div className={expanded.section}>
      <div className={expanded.label}>{T(_(labelKey))}</div>
      {job.message ? <pre className={styles.message}>{job.message}</pre> : null}
      <div className={styles.actions}>
        <button className={styles.dismiss} onClick={handleDismiss}>
          {T(_("upload.dismiss"))}
        </button>
      </div>
    </div>
  );
};

export default PushError;
