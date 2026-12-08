import { actions } from "common/actions";
import { Build } from "common/butlerd/messages";
import { PushJob } from "common/types";
import React from "react";
import { useIntl } from "react-intl";
import Icon from "renderer/basics/Icon";
import { useAppDispatch } from "renderer/hooks/redux";
import BuildFileTag from "renderer/pages/UploadPage/BuildRow/BuildFileTag";
import PushError from "renderer/pages/UploadPage/BuildRow/PushError";
import PushProgress from "renderer/pages/UploadPage/BuildRow/PushProgress";
import { RowData } from "renderer/pages/UploadPage/BuildRow/row-data";
import { T, TString, _ } from "renderer/t";
import classNames from "classnames";
import shared from "renderer/shared.module.css";
import styles from "renderer/pages/UploadPage/BuildRow/ExpandedDetails.module.css";

function formatPushedAt(date: Date | string | undefined): string {
  if (!date) return "";
  const d = typeof date === "string" ? new Date(date) : date;
  if (!d || isNaN(d.getTime())) return "";
  const dateStr = d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
  const timeStr = d.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  return `${dateStr} · ${timeStr}`;
}

interface Props {
  build: Build | null;
  pushJob?: PushJob;
  data: RowData;
}

const ExpandedDetails = ({ build, pushJob, data }: Props) => {
  const dispatch = useAppDispatch();
  const intl = useIntl();

  const copy = (text: string) => {
    dispatch(actions.copyToClipboard({ text }));
  };

  const isTerminal =
    pushJob?.status === "failed" || pushJob?.status === "cancelled";
  // Only show the progress bar while bytes are still flowing — once the
  // push hands off to the server (status="processing"), the upload is
  // done and a stuck 100% bar would just be noise.
  const showProgressBar = pushJob?.status === "pushing";

  return (
    <div className={styles.expanded}>
      <div className={styles.topRow}>
        <div className={styles.field}>
          <div className={styles.label}>{T(_("upload.expanded.filename"))}</div>
          <div className={styles.value}>
            {build?.upload?.filename ?? pushJob?.src ?? "—"}
          </div>
        </div>
        <div className={styles.field}>
          <div className={styles.label}>
            {T(_("upload.expanded.pushed_by"))}
          </div>
          <div className={styles.value}>
            {build?.createdAt ? formatPushedAt(build.createdAt) : "—"}
            {build?.user?.username ? (
              <>
                {" · "}
                {T(_("upload.expanded.by_user"))}{" "}
                <strong>{build.user.username}</strong>
              </>
            ) : null}
          </div>
        </div>
        <div className={styles.field}>
          <div className={styles.label}>{T(_("upload.expanded.build_id"))}</div>
          {build ? (
            <button
              className={classNames(shared.resetButton, styles.buildId)}
              onClick={(ev) => {
                ev.stopPropagation();
                copy(String(build.id));
              }}
            >
              {data.buildIdLabel}
            </button>
          ) : (
            <div className={styles.value}>—</div>
          )}
        </div>
      </div>
      {data.orderedFiles.length > 0 ? (
        <div className={styles.section}>
          <div className={styles.label}>{T(_("upload.expanded.files"))}</div>
          <div className={styles.files}>
            {data.orderedFiles.map((file) => (
              <BuildFileTag
                key={`${file.type}-${file.subType}`}
                file={file}
                parentBuildId={build?.parentBuildId}
              />
            ))}
          </div>
        </div>
      ) : null}
      <div className={styles.section}>
        <div className={styles.label}>
          {T(_("upload.expanded.butler_command"))}
        </div>
        <div className={styles.command}>
          <input
            readOnly
            value={data.butlerCmd}
            onClick={(ev) => ev.stopPropagation()}
            spellCheck={false}
          />
          <button
            className={styles.copy}
            onClick={(ev) => {
              ev.stopPropagation();
              copy(data.butlerCmd);
            }}
            title={TString(intl, ["menu.edit.copy"])}
          >
            <Icon icon="copy" />
          </button>
        </div>
      </div>
      {showProgressBar && pushJob ? <PushProgress job={pushJob} /> : null}
      {isTerminal && pushJob ? <PushError job={pushJob} /> : null}
    </div>
  );
};

export default ExpandedDetails;
