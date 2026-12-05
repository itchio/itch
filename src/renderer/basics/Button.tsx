import classNames from "classnames";
import { LocalizedString } from "common/types";
import React from "react";
import Icon from "renderer/basics/Icon";
import shared from "renderer/shared.module.css";
import styles from "./Button.module.css";

interface Props {
  className?: string;
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  primary?: boolean;
  hint?: LocalizedString;
  icon?: string;
  iconComponent?: JSX.Element;
  label?: JSX.Element | string;
  wide?: boolean;
  fat?: boolean;
  disabled?: boolean;
  id?: string;
  translucent?: boolean;
  type?: "button" | "submit" | "reset";
  children?: React.ReactNode;
}

const Button = ({
  className,
  primary,
  fat,
  icon,
  iconComponent,
  label,
  hint,
  wide,
  disabled,
  translucent,
  onClick,
  type = "button",
  children,
  ...restProps
}: Props) => {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      data-rh={hint ? JSON.stringify(hint) : null}
      data-rh-at="top"
      className={classNames(
        shared.resetButton,
        shared.singleLine,
        styles.button,
        className,
        primary && styles.primary,
        wide && styles.wide,
        fat && styles.fat,
        translucent && styles.translucent
      )}
      {...restProps}
    >
      {iconComponent ? iconComponent : icon ? <Icon icon={icon} /> : null}
      {label ? <div className={shared.singleLine}>{label}</div> : null}
      {children}
    </button>
  );
};

export default React.memo(Button);
