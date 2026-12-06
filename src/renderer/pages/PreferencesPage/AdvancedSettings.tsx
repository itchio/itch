import { actions } from "common/actions";
import { formatArch, formatPlatform } from "common/format/platform";
import { ambientWind } from "common/util/navigation";
import classNames from "classnames";
import React from "react";
import Icon from "renderer/basics/Icon";
import { useAppDispatch, useAppSelector } from "renderer/hooks/redux";
import BrothComponents from "renderer/pages/PreferencesPage/BrothComponents";
import Checkbox from "renderer/pages/PreferencesPage/Checkbox";
import ProxySettings from "renderer/pages/PreferencesPage/ProxySettings";
import { SettingsGroup } from "renderer/pages/PreferencesPage/SettingsGroup";
import styles from "renderer/pages/PreferencesPage/AdvancedSettings.module.css";
import page from "renderer/pages/PreferencesPage/PreferencesPage.module.css";
import shared from "renderer/shared.module.css";
import { T } from "renderer/t";

const linkButton = classNames(shared.resetButton, styles.linkButton);

const AdvancedSettings = () => {
  const dispatch = useAppDispatch();
  const platform = useAppSelector((rs) => rs.system.platform);
  const arch = useAppSelector((rs) => rs.system.arch);

  const openAppLog = () => {
    dispatch(actions.navigate({ wind: "root", url: "itch://applog" }));
  };

  const checkForGameUpdates = () => {
    dispatch(actions.checkForGameUpdates({}));
    dispatch(actions.navigate({ wind: "root", url: "itch://downloads" }));
  };

  const clearBrowsingData = () => {
    dispatch(actions.clearBrowsingDataRequest({ wind: ambientWind() }));
  };

  const openSteamShortcuts = () => {
    dispatch(actions.openSteamShortcutsDialog({}));
  };

  return (
    <>
      <h2 id="preferences-advanced-section">{T(["preferences.advanced"])}</h2>
      <div className={classNames(page.explanation, styles.form)}>
        <BrothComponents />
        <div>
          <Icon icon="security" /> {formatPlatform(platform)} {formatArch(arch)}
        </div>
        <div>
          <ProxySettings />
        </div>
        <div>
          <button className={linkButton} type="button" onClick={openAppLog}>
            {T(["preferences.advanced.open_app_log"])}
          </button>
        </div>
        <div>
          <button
            className={linkButton}
            type="button"
            onClick={checkForGameUpdates}
          >
            {T(["preferences.advanced.check_game_updates"])}
          </button>
        </div>
        <div>
          <button
            className={linkButton}
            type="button"
            id="clear-browsing-data-link"
            onClick={clearBrowsingData}
          >
            {T(["preferences.advanced.clear_browsing_data"])}
          </button>
        </div>
        <div>
          <button
            className={linkButton}
            type="button"
            onClick={openSteamShortcuts}
          >
            {T(["preferences.advanced.steam_shortcuts"])}
          </button>
        </div>
        <SettingsGroup>
          <Checkbox
            name="disableBrowser"
            label={T(["preferences.advanced.disable_browser"])}
          />
          <Checkbox
            name="disableHardwareAcceleration"
            label={T(["preferences.advanced.disable_hardware_acceleration"])}
          />
        </SettingsGroup>
      </div>
    </>
  );
};

export default AdvancedSettings;
