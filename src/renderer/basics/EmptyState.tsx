import classNames from "classnames";
import { LocalizedString } from "common/types";
import React from "react";
import Button from "renderer/basics/Button";
import Icon from "renderer/basics/Icon";
import { T } from "renderer/t";
import styles from "renderer/basics/EmptyState.module.css";

interface Props {
  bigText: LocalizedString;
  icon: string;
  smallText?: LocalizedString;
  buttonIcon?: string;
  buttonText?: LocalizedString;
  buttonAction?: React.MouseEventHandler<HTMLButtonElement>;
  componentAction?: JSX.Element;
  className?: string;
}

const EmptyState = ({
  bigText,
  smallText,
  icon,
  buttonIcon,
  buttonText,
  buttonAction,
  componentAction,
  className,
}: Props) => {
  return (
    <div className={styles.container}>
      <div className={classNames(styles.emptyState, className)}>
        <Icon icon={icon} className={styles.leader} />
        <h1>{T(bigText)}</h1>
        {smallText ? <h2>{T(smallText)}</h2> : null}
        {componentAction}
        {buttonAction ? (
          <div className={styles.buttonContainer}>
            <Button icon={buttonIcon} primary onClick={buttonAction}>
              {T(buttonText)}
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default React.memo(EmptyState);
