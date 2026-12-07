import classNames from "classnames";
import React from "react";
import shared from "renderer/shared.module.css";
import styles from "./GameTitle.module.css";

export const GameTitle = ({ title }: { title: string }) => (
  <div
    className={classNames(
      shared.singleLine,
      styles.title,
      title.length > 26
        ? styles.longer
        : title.length > 17
        ? styles.long
        : undefined
    )}
  >
    {title}
  </div>
);
