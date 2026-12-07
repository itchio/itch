import React, { useEffect, useLayoutEffect, useRef } from "react";
import { useAppSelector } from "renderer/hooks/redux";
import Vivus from "vivus";
import styles from "renderer/scenes/GateScene/LogoIndicator.module.css";

import appWhiteContour from "static/images/logos/app-white-contour.svg";

const LogoIndicator = () => {
  const progress = useAppSelector((rs) => {
    const { blockingOperation, done } = rs.setup;
    if (done) {
      return 1.0;
    }
    return blockingOperation?.progressInfo?.progress ?? 0.0;
  });

  const el = useRef<HTMLDivElement>(null);
  // set once the svg has loaded
  const vivus = useRef<Vivus | null>(null);

  const latestProgress = useRef(progress);
  useLayoutEffect(() => {
    latestProgress.current = progress;
    vivus.current?.setFrameProgress(progress);
  }, [progress]);

  useEffect(() => {
    if (!el.current) {
      return;
    }
    new Vivus(el.current, {
      file: appWhiteContour,
      type: "delayed",
      start: "manual",
      animTimingFunction: Vivus.EASE_OUT,
      onReady: (v) => {
        vivus.current = v;
        v.setFrameProgress(latestProgress.current);
      },
    });
  }, []);

  return <div className={styles.logo} ref={el} />;
};

export default LogoIndicator;
