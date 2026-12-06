import React from "react";
import { InstallLocationSummary } from "common/butlerd/messages";
import classNames from "classnames";
import shared from "renderer/shared.module.css";
import styles from "renderer/pages/LocationsPage/LocationSizeBar.module.css";
import { fileSize } from "common/format/filesize";
import { T } from "renderer/t";

interface Props {
  location: InstallLocationSummary;
}

const LocationSizeBar = ({ location }: Props) => {
  if (!location) {
    return null;
  }
  const { sizeInfo } = location;
  if (!sizeInfo || !(sizeInfo.totalSize > 0) || sizeInfo.freeSize < 0) {
    return <>{T(["preferences.install_location.size_not_available"])}</>;
  }

  const { totalSize, freeSize, installedSize } = sizeInfo;

  return (
    <div className={styles.sizeBar}>
      <div
        data-rh={JSON.stringify([
          "preferences.install_location.size_used_by_games",
          { installedSize: fileSize(installedSize) },
        ])}
      >
        <div className={classNames(shared.singleLine, styles.progress)}>
          <div
            className={styles.used}
            style={{
              right: `${(freeSize / totalSize) * 100}%`,
            }}
          />
          <span className={styles.label}>
            {T([
              "preferences.install_location.free_of_total",
              {
                freeSize: fileSize(freeSize),
                totalSize: fileSize(totalSize),
              },
            ])}
          </span>
        </div>
      </div>
    </div>
  );
};

export default LocationSizeBar;
