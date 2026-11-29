import classNames from "classnames";
import { actions } from "common/actions";
import React from "react";
import Icon from "renderer/basics/Icon";
import { useAppDispatch, useAppSelector } from "renderer/hooks/redux";
import styled from "renderer/styles";
import { T } from "renderer/t";

const StatusBarDiv = styled.div`
  position: fixed;
  transition: all 0.4s;
  bottom: -60px;
  opacity: 0;

  &.active {
    bottom: 15px;
    opacity: 1;
  }

  left: 50%;
  transform: translateX(-50%);

  animation: bottom 0.2s;
  padding: 8px 12px;
  z-index: 200;

  font-size: ${(props) => props.theme.fontSizes.sidebar};

  border-radius: 4px;
  background: ${(props) => props.theme.accent};
  border: 1px solid ${(props) => props.theme.lightAccent};
  box-shadow: 0 0 14px ${(props) => props.theme.sidebarBackground};

  display: flex;
  flex-direction: row;
  align-items: center;

  &.active {
    .self-update:hover {
      cursor: pointer;
      -webkit-filter: brightness(110%);

      &.busy {
        cursor: default;
      }
    }
  }

  .filler {
    flex-grow: 1;
  }

  .icon {
    margin-right: 8px;
  }

  .icon-cross {
    margin-left: 8px;
    -webkit-filter: brightness(90%);

    &:hover {
      -webkit-filter: none;
    }
  }
`;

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
    <StatusBarDiv className={classNames({ active })}>
      <div className="filler" />
      <div onClick={onClick}>
        {active ? (
          <>
            <Icon icon="heart-filled" />
            <span>{T(message)}</span>
            <Icon icon="cross" />
          </>
        ) : null}
      </div>
      <div className="filler" />
    </StatusBarDiv>
  );
};

export default StatusBar;
