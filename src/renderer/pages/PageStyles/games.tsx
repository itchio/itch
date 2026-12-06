import classNames from "classnames";
import React from "react";
import styles from "renderer/pages/PageStyles/games.module.css";

type DivProps = React.HTMLAttributes<HTMLDivElement>;

export const TitleBox = ({ className, ...rest }: DivProps) => (
  <div {...rest} className={classNames(styles.titleBox, className)} />
);

export const Title = ({ className, ...rest }: DivProps) => (
  <div {...rest} className={classNames(styles.title, className)} />
);

export const TitleBreak = () => <div className={styles.titleBreak} />;

export const Desc = ({ className, ...rest }: DivProps) => (
  <div {...rest} className={classNames(styles.desc, className)} />
);
