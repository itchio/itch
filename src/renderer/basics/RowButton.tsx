import classNames from "classnames";
import React from "react";
import Icon from "renderer/basics/Icon";
import shared from "renderer/shared.module.css";
import styles from "renderer/basics/RowButton.module.css";

interface Props {
  className?: string;
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  hint?: string;
  icon?: string;
  iconComponent?: JSX.Element;
  label?: JSX.Element | string;
  id?: string;
  children?: React.ReactNode;
}

const RowButton = ({
  className,
  icon,
  iconComponent: iconComponentProp,
  label,
  hint,
  onClick,
  children,
  ...restProps
}: Props) => {
  const iconComponent =
    iconComponentProp ??
    (icon ? <Icon icon={icon} className={styles.icon} /> : null);

  return (
    <button
      type="button"
      onClick={onClick}
      data-rh={hint ? JSON.stringify(hint) : null}
      data-rh-at="top"
      className={classNames(
        shared.resetButton,
        shared.singleLine,
        styles.rowButton,
        className
      )}
      {...restProps}
    >
      {iconComponent}
      {iconComponent && label ? " " : null}
      {label ? <div className={shared.singleLine}>{label}</div> : null}
      {children}
    </button>
  );
};

export default React.memo(RowButton);

interface DivProps {
  children?: React.ReactNode;
}

export const BigButtonContent = ({ children }: DivProps) => (
  <div className={styles.bigButtonContent}>{children}</div>
);

export const BigButtonRow = ({ children }: DivProps) => (
  <div className={styles.bigButtonRow}>{children}</div>
);

interface TagProps {
  children?: React.ReactNode;
}

export const Tag = React.memo(({ children }: TagProps) => {
  return <div className={styles.tag}>{children}</div>;
});
