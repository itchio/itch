import classNames from "classnames";
import React from "react";
import shared from "renderer/shared.module.css";
import styles from "./ModalWidget.module.css";

export const ModalWidgetDiv = ({
  className,
  ...rest
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    {...rest}
    className={classNames(shared.heavyInputs, styles.modalWidget, className)}
  />
);
