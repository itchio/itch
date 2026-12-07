import { actions } from "common/actions";
import { PreviewState } from "common/types";
import React from "react";
import Button from "renderer/basics/Button";
import Icon from "renderer/basics/Icon";
import LoadingCircle from "renderer/basics/LoadingCircle";
import { useAppDispatch, useAppSelector } from "renderer/hooks/redux";
import PreviewSummary from "renderer/modal-widgets/PushBuild/PreviewSummary";
import { T, _ } from "renderer/t";
import classNames from "classnames";
import styles from "./ReviewPanel.module.css";

interface Props {
  /** Set when the user clicked Push without a successful preview. The
   *  panel surfaces a callout in the otherwise-idle slot so the second
   *  click feels deliberate, not buried. */
  pendingPushConfirm: boolean;
}

const RunningPreview = ({ preview }: { preview: PreviewState }) => {
  const dispatch = useAppDispatch();
  const pct = Math.round(preview.progress * 100);

  return (
    <div className={styles.progress}>
      <LoadingCircle progress={preview.progress} />
      <span className={styles.progressText}>
        {T(_("upload.preview.running"))} {pct}%
      </span>
      <Button
        onClick={() => dispatch(actions.cancelPreview({ id: preview.id }))}
      >
        {T(_("upload.cancel"))}
      </Button>
    </div>
  );
};

const Body = ({ pendingPushConfirm }: Props) => {
  const preview = useAppSelector((rs) => rs.upload.currentPreview ?? null);

  if (preview) {
    if (preview.status === "running") {
      return <RunningPreview preview={preview} />;
    }
    if (
      preview.status === "done" &&
      preview.comparison !== undefined &&
      preview.hasParent !== undefined &&
      preview.sourceSize !== undefined &&
      preview.topChangedFiles !== undefined
    ) {
      return (
        <PreviewSummary
          hasParent={preview.hasParent}
          // parentBuildId is only meaningful (and only read) when
          // hasParent is true; the wire contract omits it otherwise.
          parentBuildId={preview.parentBuildId ?? 0}
          sourceSize={preview.sourceSize}
          comparison={preview.comparison}
          topChangedFiles={preview.topChangedFiles}
        />
      );
    }
    if (preview.status === "failed") {
      return (
        <div className={classNames(styles.banner, styles.bad)}>
          {T(_("upload.preview.failed"))}
          {preview.message ? <pre>{preview.message}</pre> : null}
        </div>
      );
    }
    if (preview.status === "cancelled") {
      return (
        <div className={classNames(styles.banner, styles.muted)}>
          {T(_("upload.preview.cancelled"))}
        </div>
      );
    }
  }

  if (pendingPushConfirm) {
    return (
      <div className={styles.callout}>
        <Icon className={styles.calloutIcon} icon="warning" />
        <span>{T(_("upload.preview.push_confirm_callout"))}</span>
      </div>
    );
  }

  return (
    <div className={styles.placeholder}>
      {T(_("upload.preview.placeholder"))}
    </div>
  );
};

const ReviewPanel = ({ pendingPushConfirm }: Props) => (
  <div className={styles.panel}>
    <div className={styles.header}>{T(_("upload.preview.header"))}</div>
    <Body pendingPushConfirm={pendingPushConfirm} />
  </div>
);

export default ReviewPanel;
