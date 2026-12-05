import classNames from "classnames";
import React from "react";
import styles from "renderer/basics/ModalButtons.module.css";

export const ModalButtons = ({
  className,
  ...rest
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div {...rest} className={classNames(styles.modalButtons, className)} />
);

export const ModalButtonSpacer = () => <div className={styles.spacer} />;
