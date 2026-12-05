import classNames from "classnames";
import React from "react";
import shared from "renderer/shared.module.css";
import styles from "./Link.module.css";

interface Props {
  id?: string;
  onClick?: React.EventHandler<React.MouseEvent<HTMLButtonElement>>;
  onContextMenu?: React.EventHandler<React.MouseEvent<HTMLButtonElement>>;
  label?: JSX.Element | string;
  children?: string | JSX.Element | (string | JSX.Element)[];
  className?: string;
}

const Link: React.FC<Props> = (props) => {
  const { label, children, className, ...restProps } = props;

  return (
    <button
      type="button"
      {...restProps}
      className={classNames(shared.resetButton, styles.link, className)}
    >
      {label}
      {children}
    </button>
  );
};

export default React.memo(Link);
