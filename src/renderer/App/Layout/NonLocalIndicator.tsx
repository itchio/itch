import React from "react";
import urls from "common/constants/urls";
import styles from "./NonLocalIndicator.module.css";

const NonLocalIndicator = () => {
  if (urls.itchio === urls.originalItchio) {
    return null;
  }

  return (
    <div
      className={styles.indicator}
      title="itch is running off a private itch.io instance"
    >
      {urls.itchio}
    </div>
  );
};

export default NonLocalIndicator;
