import { fileSize } from "common/format/filesize";
import { PushJob } from "common/types";
import React from "react";
import { T, _ } from "renderer/t";
import expanded from "renderer/pages/UploadPage/BuildRow/ExpandedDetails.module.css";
import styles from "renderer/pages/UploadPage/BuildRow/PushProgress.module.css";

function pushPhaseKey(job: PushJob): string {
  const {
    readBytes = 0,
    totalBytes = 0,
    uploadedBytes = 0,
    patchBytes = 0,
  } = job;
  if (totalBytes === 0 && readBytes === 0) {
    return "upload.progress.phase.preparing";
  }
  if (totalBytes > 0 && readBytes < totalBytes) {
    return "upload.progress.phase.diffing";
  }
  if (patchBytes > 0 && uploadedBytes < patchBytes) {
    return "upload.progress.phase.uploading";
  }
  return "upload.progress.phase.finishing";
}

function formatBps(bps: number | undefined): string {
  if (!bps || bps <= 0) return "";
  return `${fileSize(bps)}/s`;
}

function formatEta(eta: number | undefined): string {
  if (!eta || eta <= 0) return "";
  if (eta < 60) return `${Math.round(eta)}s`;
  const m = Math.floor(eta / 60);
  const s = Math.round(eta % 60);
  return `${m}m ${s}s`;
}

const PushProgress = ({ job }: { job: PushJob }) => {
  const phaseKey = pushPhaseKey(job);
  const pct = Math.round((job.progress ?? 0) * 100);
  const bpsText = formatBps(job.bps);
  const etaText = formatEta(job.eta);
  const metaParts: React.ReactNode[] = [];
  if (bpsText) metaParts.push(bpsText);
  if (etaText) {
    metaParts.push(T(["upload.progress.eta", { eta: etaText }]));
  }

  const hasReadStats = (job.totalBytes ?? 0) > 0;
  const hasUploadStats =
    (job.uploadedBytes ?? 0) > 0 || (job.patchBytes ?? 0) > 0;

  return (
    <div className={expanded.section}>
      <div className={styles.header}>
        <div className={styles.phase}>
          {T(_(phaseKey))} · {pct}%
        </div>
        {metaParts.length > 0 ? (
          <div className={styles.meta}>
            {metaParts.map((part, i) => (
              <React.Fragment key={i}>
                {i > 0 ? " · " : null}
                {part}
              </React.Fragment>
            ))}
          </div>
        ) : null}
      </div>
      <div className={styles.bar}>
        <div className={styles.fill} style={{ width: `${pct}%` }} />
      </div>
      {hasReadStats || hasUploadStats ? (
        <div className={styles.breakdown}>
          {hasReadStats ? (
            <span>
              {T(_("upload.progress.read"))}{" "}
              <strong>
                {fileSize(job.readBytes ?? 0)} / {fileSize(job.totalBytes!)}
              </strong>
            </span>
          ) : null}
          {hasUploadStats ? (
            <span>
              {T(_("upload.progress.uploaded"))}{" "}
              <strong>{fileSize(job.uploadedBytes ?? 0)}</strong>
              {(job.patchBytes ?? 0) > 0 ? (
                <>
                  {" "}
                  {T([
                    "upload.progress.patch_size",
                    { size: fileSize(job.patchBytes!) },
                  ])}
                </>
              ) : null}
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};

export default PushProgress;
