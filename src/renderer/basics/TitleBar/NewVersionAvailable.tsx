import classNames from "classnames";
import { actions } from "common/actions";
import React from "react";
import Icon from "renderer/basics/Icon";
import { useAppDispatch, useAppSelector } from "renderer/hooks/redux";
import shared from "renderer/shared.module.css";
import { T } from "renderer/t";
import styles from "renderer/basics/TitleBar/NewVersionAvailable.module.css";

const NewVersionAvailable = () => {
  const dispatch = useAppDispatch();
  const available = useAppSelector((rs) => {
    const pkg = rs.broth.packages[rs.system.appName];
    return pkg && pkg.stage === "need-restart";
  });

  if (!available) {
    return null;
  }

  const onClick = () => {
    dispatch(actions.relaunchRequest({}));
  };

  return (
    <button
      type="button"
      className={classNames(shared.resetButton, styles.newVersionAvailable)}
      onClick={onClick}
    >
      <Icon icon="install" />
      {T(["prompt.self_update_ready.short"])}
    </button>
  );
};

export default React.memo(NewVersionAvailable);
