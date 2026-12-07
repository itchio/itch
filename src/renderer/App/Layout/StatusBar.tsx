import classNames from "classnames";
import { actions } from "common/actions";
import React from "react";
import Icon from "renderer/basics/Icon";
import { useAppDispatch, useAppSelector } from "renderer/hooks/redux";
import { T } from "renderer/t";
import styles from "./StatusBar.module.css";

/**
 * Displays our current progress when checking for updates, etc.
 */
const StatusBar = () => {
  const dispatch = useAppDispatch();
  const message = useAppSelector((rs) => rs.status.messages[0]);
  const active = message !== undefined;

  const onClick = () => {
    if (active) {
      dispatch(actions.dismissStatusMessage({}));
    }
  };

  return (
    <div
      className={classNames(styles.statusBar, active && styles.active)}
      onClick={onClick}
    >
      {active ? (
        <>
          <Icon icon="heart-filled" />
          <span>{T(message)}</span>
          <Icon icon="cross" />
        </>
      ) : null}
    </div>
  );
};

export default StatusBar;
