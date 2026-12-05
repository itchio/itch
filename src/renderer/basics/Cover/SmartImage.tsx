import classNames from "classnames";
import React, { useLayoutEffect } from "react";
import styles from "renderer/basics/Cover/SmartImage.module.css";

interface Props {
  src?: string;
  alt?: string;
  error?: boolean;
  onLoadStart: () => void;
  onLoadEnd: () => void;
  onError: () => void;
}

const SmartImage = ({ onLoadStart, onLoadEnd, error, ...restProps }: Props) => {
  // a new src is a new load. Layout effect so it always runs before the
  // image can report that it loaded
  useLayoutEffect(() => {
    onLoadStart();
  }, [restProps.src]);

  return (
    <img
      {...restProps}
      className={classNames(styles.image, error && styles.error)}
      onLoad={onLoadEnd}
    />
  );
};

export default SmartImage;
