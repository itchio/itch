import { actions } from "common/actions";
import { ambientWind } from "common/util/navigation";
import React from "react";
import Filler from "renderer/basics/Filler";
import { useAppDispatch, useAppSelector } from "renderer/hooks/redux";
import { getUserCoverURL } from "renderer/util/get-user-cover-url";
import classNames from "classnames";
import shared from "renderer/shared.module.css";
import styles from "renderer/basics/TitleBar/UserMenu.module.css";

const UserMenu = () => {
  const dispatch = useAppDispatch();
  const me = useAppSelector((rs) => rs.profile.profile?.user);
  if (!me) {
    return null; // cf. #1405
  }

  const openMenu = (e: React.MouseEvent<any>) => {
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
      className={classNames(shared.resetButton, styles.userMenu, "user-menu")}
      onMouseDown={openMenu}
    >
      <img src={getUserCoverURL(me)} />
      <span className={shared.singleLine}>{me.displayName || me.username}</span>
      <Filler />
    </button>
  );
};

export default UserMenu;
