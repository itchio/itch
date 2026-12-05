import classNames from "classnames";
import { LocalizedString } from "common/types";
import React from "react";
import { useIntl } from "react-intl";
import Icon from "renderer/basics/Icon";
import shared from "renderer/shared.module.css";
import { TString } from "renderer/t";
import styles from "./IconButton.module.css";

interface Props {
  icon?: string | JSX.Element;
  disabled?: boolean;
  className?: string;
  id?: string;
  title?: string;
  hint?: LocalizedString;
  hintPosition?: "top" | "left" | "right" | "bottom";

  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  onMouseDown?: React.MouseEventHandler<HTMLButtonElement>;
  onContextMenu?: React.MouseEventHandler<HTMLButtonElement>;
  big?: boolean;
  huge?: boolean;
  enormous?: boolean;
  emphasized?: boolean;
}

const IconButton = ({
  className,
  big,
  huge,
  enormous,
  emphasized,
  disabled,
  icon,
  hint,
  hintPosition = "top",
  ...restProps
}: Props) => {
  const intl = useIntl();
  const ariaLabel = hint ? TString(intl, hint) : restProps.title;

  return (
    <button
      type="button"
      disabled={disabled}
      className={classNames(
        shared.resetButton,
        styles.iconButton,
        className,
        big && styles.big,
        huge && styles.huge,
        enormous && styles.enormous,
        emphasized && styles.emphasized
      )}
      data-rh={hint ? JSON.stringify(hint) : null}
      data-rh-at={hintPosition}
      aria-label={ariaLabel}
      {...restProps}
    >
      {typeof icon === "string" ? <Icon icon={icon} /> : icon}
    </button>
  );
};

export default React.memo(IconButton);
