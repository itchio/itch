import React, { useEffect } from "react";
import { dispatchTabPageUpdate } from "renderer/helpers/tab-utils";
import { useAppDispatch } from "renderer/hooks/redux";
import { useTab } from "renderer/hooks/useTab";
import AdvancedSettings from "renderer/pages/PreferencesPage/AdvancedSettings";
import BehaviorSettings from "renderer/pages/PreferencesPage/BehaviorSettings";
import LanguageSettings from "renderer/pages/PreferencesPage/LanguageSettings";
import { MeatProps } from "renderer/scenes/HubScene/Meats/types";
import Page from "renderer/pages/common/Page";
import styles from "renderer/pages/PreferencesPage/PreferencesPage.module.css";
import InstallLocationSettings from "renderer/pages/PreferencesPage/InstallLocationSettings";

const PreferencesPage = (_props: MeatProps) => {
  const tab = useTab();
  const dispatch = useAppDispatch();

  useEffect(() => {
    dispatchTabPageUpdate(
      { tab, dispatch },
      { label: ["sidebar.preferences"] }
    );
  }, [tab, dispatch]);

  return (
    <Page>
      <div className={styles.content}>
        <LanguageSettings />
        <InstallLocationSettings />
        <BehaviorSettings />
        <AdvancedSettings />
      </div>
    </Page>
  );
};

export default PreferencesPage;
