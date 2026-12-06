import classNames from "classnames";
import React from "react";
import LoadingCircle from "renderer/basics/LoadingCircle";
import { useAppSelector } from "renderer/hooks/redux";
import { T, _ } from "renderer/t";
import styles from "renderer/pages/common/ScanningIndicator.module.css";

const ScanningIndicator = () => {
  const progress = useAppSelector((rs) => rs.system.locationScanProgress);
  const active = progress != null;

  return (
    <div
      className={classNames(styles.scanningIndicator, active && styles.active)}
    >
      {active ? (
        <>
          <LoadingCircle progress={progress} />
          {T(_("preferences.scan_install_locations.title"))}
        </>
      ) : null}
    </div>
  );
};

export default ScanningIndicator;
