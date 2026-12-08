import classNames from "classnames";
import { actions } from "common/actions";
import env from "renderer/env";
import { Space } from "common/helpers/space";
import { titleBarHeight } from "common/constants/windows";
import { ExtendedWindow, TabInstance } from "common/types";
import { ambientWind, ambientWindState } from "common/util/navigation";
import React, { useEffect } from "react";
import NewVersionAvailable from "renderer/basics/TitleBar/NewVersionAvailable";
import UserMenu from "renderer/basics/TitleBar/UserMenu";
import { useAppDispatch, useAppSelector } from "renderer/hooks/redux";
import modals from "renderer/modals";
import { T } from "renderer/t";
import { isSecretClick } from "common/helpers/secret-click";
import shared from "renderer/shared.module.css";
import styles from "renderer/basics/TitleBar/TitleBar.module.css";

const emptyObj = {} as TabInstance;

// never shorter than the window controls, which main resizes after a zoom
const titleBarStyle = {
  height: `max(${titleBarHeight}px, env(titlebar-area-height, 0px))`,
};

interface Props {
  tab: string;
}

const TitleBar = ({ tab }: Props) => {
  const dispatch = useAppDispatch();
  const tabInstance = useAppSelector(
    (rs) => ambientWindState(rs).tabInstances[tab] || emptyObj
  );
  const macos = useAppSelector((rs) => rs.system.macos);

  // there is no zoom event. A zoom changes devicePixelRatio and resizes the
  // viewport
  useEffect(() => {
    if (macos) {
      return;
    }
    let scale: number | undefined;
    const check = () => {
      if (window.devicePixelRatio !== scale) {
        scale = window.devicePixelRatio;
        dispatch(actions.windZoomChanged({ wind: ambientWind() }));
      }
    };
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, [dispatch, macos]);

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
      style={titleBarStyle}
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
