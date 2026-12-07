import React from "react";
import classNames from "classnames";

import { T } from "renderer/t";

import { LocalizedString } from "common/types";

import Filler from "renderer/basics/Filler";
import LoadingCircle from "renderer/basics/LoadingCircle";
import Icon from "renderer/basics/Icon";
import IconButton from "renderer/basics/IconButton";
import { isSecretClick } from "common/helpers/secret-click";
import shared from "renderer/shared.module.css";
import styles from "./Item.module.css";

interface Props {
  tab: string;
  url: string | null;
  resource: string | null | undefined;
  label: LocalizedString | null | undefined;
  active: boolean;
  count: number;
  sublabel: LocalizedString | null;
  progress: number | null;

  icon: string | null | undefined;

  loading: boolean | undefined;

  onClick?: () => void;
  onClose?: (() => void) | null;
  onContextMenu?: React.MouseEventHandler<HTMLElement>;
  onExplore?: (tabId: string) => void;
}

const Item = ({
  tab,
  url,
  resource,
  label,
  active,
  count,
  sublabel,
  progress,
  icon,
  loading,
  onClick,
  onClose,
  onContextMenu,
  onExplore,
}: Props) => {
  const onButtonClick = (e: React.MouseEvent<HTMLElement>) => {
    if (isSecretClick(e) && onExplore) {
      onExplore(tab);
      return;
    }
    onClick?.();
  };

  const onMouseUp = (e: React.MouseEvent<HTMLElement>) => {
    if (e.button === 1) {
      // middle click
      onClose?.();
    }
  };

  const onCloseClick = (e: React.MouseEvent<any>) => {
    e.stopPropagation();
    onClose?.();
  };

  const progressStyle = {
    width: `${Math.max(0, Math.min(1, progress || 0)) * 100}%`,
  };

  return (
    <div className={classNames(styles.item, active && styles.active)}>
      <button
        className={classNames(
          shared.resetButton,
          styles.button,
          onClose && styles.closable
        )}
        data-rh-at="right"
        data-rh={sublabel ? JSON.stringify(sublabel) : null}
        onClick={onButtonClick}
        onMouseUp={onMouseUp}
        onContextMenu={onContextMenu}
        data-id={tab}
        data-url={url}
        data-resource={resource}
      >
        <div className={styles.row}>
          <div className={styles.iconContainer}>
            {loading ? (
              <LoadingCircle progress={-1} />
            ) : (
              <Icon icon={icon || "tag"} />
            )}
          </div>
          <div className={classNames(shared.singleLine, styles.label)}>
            {T(label)}
          </div>
          {count > 0 ? <span className={styles.count}>{count}</span> : null}
          <Filler />
          {progress !== null ? (
            <div className={styles.progress}>
              <div className={styles.progressInner} style={progressStyle} />
            </div>
          ) : null}
        </div>
      </button>
      {onClose ? (
        <IconButton
          className={classNames("tab-close-button", styles.close)}
          icon="cross"
          onClick={onCloseClick}
        />
      ) : null}
    </div>
  );
};

export default Item;
