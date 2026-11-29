import React, { useEffect, useLayoutEffect, useRef } from "react";
import { useAppSelector } from "renderer/hooks/redux";
import styled from "renderer/styles";
import Vivus from "vivus";

import appWhiteContour from "static/images/logos/app-white-contour.svg";

const LogoIndicatorDiv = styled.div`
  pointer-events: none;

  margin-top: 50px;

  &,
  svg {
    height: 170px;
    width: 430px;
  }

  svg {
    display: block;
    overflow: hidden;

    path {
      transition: stroke-dashoffset 2s ease-out;
    }
  }
`;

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

  return <LogoIndicatorDiv id="logo-indicator-div" ref={el} />;
};

export default LogoIndicator;
