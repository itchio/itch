import { actions } from "common/actions";
import { ambientWind } from "common/util/navigation";
import React from "react";
import Filler from "renderer/basics/Filler";
import { useAppDispatch, useAppSelector } from "renderer/hooks/redux";
import styled, * as styles from "renderer/styles";
import { getUserCoverURL } from "renderer/util/get-user-cover-url";

const UserMenuButton = styled.button`
  ${styles.resetButton};

  display: flex;
  flex-direction: row;
  align-items: center;

  padding: 8px;
  margin-right: 8px;

  transition: background 0.2s;
  &:hover {
    background: rgba(0, 0, 0, 0.2);
    cursor: pointer;
  }

  animation: ${styles.animations.enterTop} 0.2s;

  .icon {
    margin: 0;
    transition: all 0.2s;
  }

  img {
    height: 24px;
    width: 24px;
    margin-right: 8px;
    border-radius: 2px;
    flex-shrink: 0;
  }

  span {
    flex-shrink: 1;
    ${styles.singleLine};
  }
`;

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
    <UserMenuButton type="button" className="user-menu" onMouseDown={openMenu}>
      <img src={getUserCoverURL(me)} />
      <span>{me.displayName || me.username}</span>
      <Filler />
    </UserMenuButton>
  );
};

export default UserMenu;
