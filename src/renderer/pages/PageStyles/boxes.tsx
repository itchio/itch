import classNames from "classnames";
import React from "react";
import styles from "renderer/pages/PageStyles/boxes.module.css";

type DivProps = React.HTMLAttributes<HTMLDivElement>;

export const Box = ({ className, ...rest }: DivProps) => (
  <div {...rest} className={classNames(styles.box, className)} />
);

export const BoxInner = ({ className, ...rest }: DivProps) => (
  <div {...rest} className={classNames(styles.boxInner, className)} />
);
