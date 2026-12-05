import classNames from "classnames";
import React from "react";
import styles from "./ModalWidget.module.css";

export const ModalWidgetDiv = ({
  className,
  ...rest
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div {...rest} className={classNames(styles.modalWidget, className)} />
);
