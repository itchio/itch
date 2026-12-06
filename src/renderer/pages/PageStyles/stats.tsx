import classNames from "classnames";
import React from "react";
import styles from "renderer/pages/PageStyles/stats.module.css";

type DivProps = React.HTMLAttributes<HTMLDivElement>;

export const StatBox = ({ className, ...rest }: DivProps) => (
  <div {...rest} className={classNames(styles.statBox, className)} />
);

export const StatNumber = ({ className, ...rest }: DivProps) => (
  <div {...rest} className={classNames(styles.statNumber, className)} />
);
