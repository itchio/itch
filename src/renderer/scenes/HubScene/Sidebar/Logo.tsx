import classNames from "classnames";
import { actions } from "common/actions";
import React from "react";
import { useAppDispatch, useAppSelector } from "renderer/hooks/redux";
import modals from "renderer/modals";
import { ambientWind } from "common/util/navigation";
import { isSecretClick } from "common/helpers/secret-click";
import appWhiteLogo from "static/images/logos/app-white.svg";
import shared from "renderer/shared.module.css";
import styles from "./Logo.module.css";

const Logo = () => {
  const dispatch = useAppDispatch();
  const appVersion = useAppSelector((rs) => rs.system.appVersion);

  const onClick = (e: React.MouseEvent<any>) => {
    if (isSecretClick(e)) {
      dispatch(
        actions.openModal(
          modals.secretSettings.make({
            wind: "root",
            title: "Secret settings",
            message: "",
            widgetParams: {},
          })
        )
      );
      return;
    }

    if (e.button === 0) {
      dispatch(
        actions.openUserMenu({
          wind: ambientWind(),
          clientX: e.clientX,
          clientY: e.clientY,
        })
      );
    }
  };

  return (
    <button
      type="button"
      title={appVersion}
      className={classNames(shared.resetButton, styles.logo)}
      onClick={onClick}
    >
      <img src={appWhiteLogo} />
    </button>
  );
};

export default React.memo(Logo);
