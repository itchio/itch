import React from "react";
import classNames from "classnames";

import Circle from "renderer/basics/LoadingCircle/Circle";
import styles from "./LoadingCircle.module.css";

interface LoadingCircleProps {
  className?: string;
  progress: number;
  bare?: boolean;
  wide?: boolean;
  huge?: boolean;
}

const LoadingCircle = ({
  className,
  progress,
  bare,
  wide,
  huge,
}: LoadingCircleProps) => {
  return (
    <span
      className={classNames(
        styles.container,
        className,
        { bare },
        wide && styles.wide,
        huge && styles.huge
      )}
      role="progressbar"
      aria-valuenow={Math.round(progress * 100)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <Circle
        percent={progress > 0 ? progress * 100.0 : 100 / 3}
        trailWidth={3}
        trailColor="#e0e0e2"
        strokeWidth={15}
        strokeColor="white"
      />
    </span>
  );
};

export default React.memo(LoadingCircle);
