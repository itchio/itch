import {
  BuildFile,
  BuildFileState,
  BuildFileSubType,
  BuildFileType,
} from "common/butlerd/messages";
import { fileSize } from "common/format/filesize";
import React from "react";
import { T, _ } from "renderer/t";
import classNames from "classnames";
import styles from "renderer/pages/UploadPage/BuildRow/BuildFileTag.module.css";

interface Props {
  file: BuildFile;
  /** parentBuildId of the build the file belongs to, if any */
  parentBuildId?: number;
}

const BuildFileTag = ({ file, parentBuildId }: Props) => {
  const failed = file.state === BuildFileState.Failed;
  const pending =
    file.state === BuildFileState.Created ||
    file.state === BuildFileState.Uploading;
  const isOptimizedPatch =
    file.type === BuildFileType.Patch &&
    file.subType === BuildFileSubType.Optimized;
  // Optimized patches and archives for a build with a parent are generated
  // on a remote server, not uploaded directly by the user, so report them
  // as "processing" rather than "uploading".
  const serverProcessed =
    (parentBuildId ?? -1) > 0 &&
    (isOptimizedPatch || file.type === BuildFileType.Archive);
  const meta: string[] = [];
  if (file.size > 0) meta.push(fileSize(file.size));
  if (file.state !== BuildFileState.Uploaded) {
    meta.push(serverProcessed && pending ? "processing" : file.state);
  }
  const typeSuffix = isOptimizedPatch ? "patch_optimized" : file.type;
  const typeKey = `upload.file_type.${typeSuffix}`;
  const hintKey = `upload.file_type.${typeSuffix}_hint`;
  return (
    <div
      className={classNames(
        styles.tag,
        failed ? styles.failed : pending && styles.pending
      )}
      data-rh={JSON.stringify(_(hintKey))}
      data-rh-at="top"
    >
      <span className={styles.type}>{T(_(typeKey))}</span>
      {meta.length > 0 ? (
        <span className={styles.meta}>· {meta.join(" · ")}</span>
      ) : null}
    </div>
  );
};

export default BuildFileTag;
