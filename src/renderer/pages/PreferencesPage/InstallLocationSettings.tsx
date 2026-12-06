import React from "react";
import { T } from "renderer/t";
import styles from "renderer/pages/PreferencesPage/InstallLocationSettings.module.css";
import Button from "renderer/basics/Button";
import { actions } from "common/actions";
import { useAppDispatch } from "renderer/hooks/redux";

const InstallLocationSettings = () => {
  const dispatch = useAppDispatch();

  const onManage = () => {
    dispatch(
      actions.navigate({
        wind: "root",
        url: "itch://locations",
      })
    );
  };

  return (
    <>
      <h2>{T(["preferences.install_locations"])}</h2>
      <div className={styles.buttons}>
        <Button
          icon="cog"
          label={T(["install_locations.manage"])}
          onClick={onManage}
        />
      </div>
    </>
  );
};

export default InstallLocationSettings;
