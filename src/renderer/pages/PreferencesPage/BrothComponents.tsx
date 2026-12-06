import { actions } from "common/actions";
import classNames from "classnames";
import React from "react";
import Icon from "renderer/basics/Icon";
import { useAppDispatch, useAppSelector } from "renderer/hooks/redux";
import BrothComponent from "renderer/pages/PreferencesPage/BrothComponent";
import styles from "renderer/pages/PreferencesPage/BrothComponents.module.css";
import shared from "renderer/shared.module.css";
import { T } from "renderer/t";

const BrothComponents = () => {
  const dispatch = useAppDispatch();
  const packageNames = useAppSelector((rs) => rs.broth.packageNames);

  const checkForUpdates = () => {
    dispatch(actions.checkForComponentUpdates({ manual: true }));
  };

  return (
    <div>
      <Icon icon="list" /> {T(["preferences.advanced.components"])}
      <button
        type="button"
        className={classNames(shared.resetButton, styles.checkUpdates)}
        onClick={checkForUpdates}
      >
        {T(["menu.help.check_for_update"])}
      </button>
      {packageNames.map((name) => (
        <BrothComponent key={name} name={name} />
      ))}
    </div>
  );
};

export default BrothComponents;
