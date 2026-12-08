import React from "react";
import classNames from "classnames";

import Circle from "renderer/basics/LoadingCircle/Circle";
import styles from "./LoadingCircle.module.css";

interface LoadingCircleProps {
  className?: string;
  /** from 0 to 1. Left out, the circle just spins */
  progress?: number;
  wide?: boolean;
  huge?: boolean;
}

const LoadingCircle = ({
  className,
  progress,
  wide,
  huge,
}: LoadingCircleProps) => {
  const known = progress !== undefined && progress >= 0;

  return (
    <span
      className={classNames(
        styles.container,
        className,
        wide && styles.wide,
        huge && styles.huge
      )}
      role="progressbar"
      aria-valuenow={known ? Math.round(progress * 100) : undefined}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <Circle
        percent={known && progress > 0 ? progress * 100.0 : 100 / 3}
        trailWidth={3}
        trailColor="#e0e0e2"
        strokeWidth={15}
        strokeColor="white"
      />
    </span>
  );
};

export default React.memo(LoadingCircle);
