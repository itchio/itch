import classNames from "classnames";
import { actions } from "common/actions";
import env from "renderer/env";
import { Space } from "common/helpers/space";
import { titleBarHeight } from "common/constants/windows";
import { ExtendedWindow, TabInstance } from "common/types";
import { ambientWind, ambientWindState } from "common/util/navigation";
import React from "react";
import NewVersionAvailable from "renderer/basics/TitleBar/NewVersionAvailable";
import UserMenu from "renderer/basics/TitleBar/UserMenu";
import { useAppDispatch, useAppSelector } from "renderer/hooks/redux";
import modals from "renderer/modals";
import { T } from "renderer/t";
import { isSecretClick } from "common/helpers/secret-click";
import shared from "renderer/shared.module.css";
import styles from "renderer/basics/TitleBar/TitleBar.module.css";

const emptyObj = {} as TabInstance;

interface Props {
  tab: string;
}

const TitleBar = ({ tab }: Props) => {
  const dispatch = useAppDispatch();
  const tabInstance = useAppSelector(
    (rs) => ambientWindState(rs).tabInstances[tab] || emptyObj
  );
  const macos = useAppSelector((rs) => rs.system.macos);

  const iw = (window as unknown as ExtendedWindow).windSpec;
  const secondary = iw.role == "secondary";

  let label = Space.fromInstance(tab, tabInstance).lazyLabel();

  const loggedIn = tab !== "login";
  if (!loggedIn) {
    if (macos) {
      label = "";
    } else {
      label = env.appName;
    }
  }

  const onClick = (e: React.MouseEvent<any>) => {
    if (isSecretClick(e)) {
      dispatch(
        actions.openModal(
          modals.secretSettings.make({
            wind: ambientWind(),
            title: "Secret settings",
            message: "",
            widgetParams: {},
          })
        )
      );
    }
  };

  return (
    <div
      className={classNames(
        styles.titleBar,
        (secondary || !loggedIn) && styles.fullWidth
      )}
      style={{ height: titleBarHeight }}
    >
      <div
        id="title-draggable"
        className={classNames(shared.singleLine, styles.draggable)}
        onClick={onClick}
      >
        <div className={styles.draggableInner}>
          {secondary ? <div className={styles.filler} /> : null}
          <div className={classNames(shared.singleLine, styles.title)}>
            {T(label)}
          </div>
          <div className={styles.filler} />
        </div>
      </div>
      {secondary ? null : (
        <>
          {loggedIn ? <UserMenu /> : null}
          <NewVersionAvailable />
        </>
      )}
      <div className={styles.spacer} />
    </div>
  );
};

export default TitleBar;
