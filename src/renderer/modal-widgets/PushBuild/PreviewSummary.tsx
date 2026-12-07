import {
  PublishPushComparison,
  PublishPushPreviewEntry,
  PublishPushTopChangedFiles,
} from "common/butlerd/messages";
import { fileSize } from "common/format/filesize";
import React, { useState } from "react";
import { T, _ } from "renderer/t";
import classNames from "classnames";
import shared from "renderer/shared.module.css";
import styles from "./PreviewSummary.module.css";

type ChangedFilter = "new" | "modified" | "deleted";

function headerKey(filter: ChangedFilter | null): string {
  switch (filter) {
    case "new":
      return "upload.preview.top_changed_files_new";
    case "modified":
      return "upload.preview.top_changed_files_modified";
    case "deleted":
      return "upload.preview.top_changed_files_deleted";
    default:
      return "upload.preview.top_changed_files";
  }
}

interface FilterStatProps {
  category: ChangedFilter;
  count: number;
  bytes: number;
  countPrefix: string;
  labelKey: string;
  active: boolean;
  onToggle: () => void;
}

const FilterStat = ({
  category,
  count,
  bytes,
  countPrefix,
  labelKey,
  active,
  onToggle,
}: FilterStatProps) => {
  const empty = count === 0;
  return (
    <button
      type="button"
      className={classNames(
        styles.stat,
        styles[category],
        styles.clickable,
        active && styles.active
      )}
      disabled={empty}
      aria-pressed={active}
      onClick={empty ? undefined : onToggle}
    >
      <div className={styles.statLine}>
        <div className={styles.count}>
          {countPrefix}
          {count}
        </div>
        <div className={styles.label}>{T(_(labelKey))}</div>
      </div>
      <div className={styles.bytes}>{fileSize(bytes)}</div>
    </button>
  );
};

interface ChangedFilesProps {
  topChangedFiles: PublishPushTopChangedFiles;
  /** null shows the biggest changes of every kind */
  filter: ChangedFilter | null;
}

const ChangedFiles = ({ topChangedFiles, filter }: ChangedFilesProps) => {
  // every kind of change together, biggest first, same cut-off as butler
  const merged = [
    ...topChangedFiles.new,
    ...topChangedFiles.modified,
    ...topChangedFiles.deleted,
  ]
    .sort(
      (a, b) =>
        b.size - a.size || (a.path < b.path ? -1 : a.path > b.path ? 1 : 0)
    )
    .slice(0, 20);

  const list: PublishPushPreviewEntry[] = filter
    ? topChangedFiles[filter]
    : merged;
  if (!list || list.length === 0) {
    return null;
  }

  return (
    <div className={styles.changedFiles}>
      <div className={styles.changedHeader}>{T(_(headerKey(filter)))}</div>
      <div className={styles.changedList}>
        {list.map((e) => (
          <div className={styles.changedRow} key={`${e.status}:${e.path}`}>
            <span className={classNames(styles.status, styles[e.status])}>
              {T(_(`upload.preview.${e.status}`))}
            </span>
            <span
              className={classNames(shared.singleLine, styles.changedPath)}
              title={e.path}
            >
              {e.path}
            </span>
            <span className={styles.changedSize}>{fileSize(e.size)}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

interface Props {
  hasParent: boolean;
  parentBuildId: number;
  sourceSize: number;
  comparison: PublishPushComparison;
  topChangedFiles: PublishPushTopChangedFiles;
}

const PreviewSummary = ({
  hasParent,
  parentBuildId,
  sourceSize,
  comparison,
  topChangedFiles,
}: Props) => {
  const [filter, setFilter] = useState<ChangedFilter | null>(null);

  if (!hasParent) {
    const totalFiles = comparison.new + comparison.same;
    return (
      <div className={styles.summary}>
        <div className={styles.header}>
          <span>{T(_("upload.preview.first_build"))}</span>
          <span className={styles.sourceSize}>
            {T(["upload.preview.source_size", { size: fileSize(sourceSize) }])}
          </span>
        </div>
        <div className={styles.freshNote}>
          {T([
            "upload.preview.files_to_upload",
            { count: totalFiles, size: fileSize(comparison.newBytes) },
          ])}
        </div>
        <ChangedFiles topChangedFiles={topChangedFiles} filter={null} />
      </div>
    );
  }

  // If a filter is set but its category has no entries (e.g. user
  // re-previewed onto data with no deletions while the DELETED filter
  // was active), treat it as no filter so the stale highlight clears
  // and the merged list shows up instead of an empty section.
  const effectiveFilter = filter && comparison[filter] > 0 ? filter : null;
  const toggle = (category: ChangedFilter) => () =>
    setFilter((filter) => (filter === category ? null : category));

  return (
    <div className={styles.summary}>
      <div className={styles.header}>
        <span>{T(["upload.preview.compared_to", { parentBuildId }])}</span>
        <span className={styles.sourceSize}>
          {T(["upload.preview.source_size", { size: fileSize(sourceSize) }])}
        </span>
      </div>
      <div className={styles.stats}>
        <FilterStat
          category="new"
          count={comparison.new}
          bytes={comparison.newBytes}
          countPrefix="+"
          labelKey="upload.preview.new"
          active={effectiveFilter === "new"}
          onToggle={toggle("new")}
        />
        <FilterStat
          category="modified"
          count={comparison.modified}
          bytes={comparison.modifiedBytes}
          countPrefix="~"
          labelKey="upload.preview.modified"
          active={effectiveFilter === "modified"}
          onToggle={toggle("modified")}
        />
        <FilterStat
          category="deleted"
          count={comparison.deleted}
          bytes={comparison.deletedBytes}
          countPrefix="−"
          labelKey="upload.preview.deleted"
          active={effectiveFilter === "deleted"}
          onToggle={toggle("deleted")}
        />
        <div className={styles.stat}>
          <div className={styles.statLine}>
            <div className={styles.count}>·{comparison.same}</div>
            <div className={styles.label}>{T(_("upload.preview.same"))}</div>
          </div>
          <div className={styles.bytes}>{fileSize(comparison.sameBytes)}</div>
        </div>
      </div>
      <ChangedFiles
        topChangedFiles={topChangedFiles}
        filter={effectiveFilter}
      />
    </div>
  );
};

export default PreviewSummary;
