import classNames from "classnames";
import { actions } from "common/actions";
import { RootState } from "common/types";
import {
  ambientNavigation,
  ambientTab,
  ambientWind,
  ambientWindState,
} from "common/util/navigation";
import React from "react";
import { useStore } from "react-redux";
import TitleBar from "renderer/basics/TitleBar";
import { useAppDispatch, useAppSelector } from "renderer/hooks/redux";
import modals from "renderer/modals";
import Meat from "renderer/scenes/HubScene/Meats/Meat";
import { TabProvider } from "renderer/hooks/useTab";
import styles from "./Meats.module.css";

interface MeatTabItemProps {
  tab: string;
  visible: boolean;
}

const MeatTabItem = ({ tab, visible }: MeatTabItemProps) => {
  const url = useAppSelector((rs) => ambientTab(rs, { tab }).location?.url);
  const resource = useAppSelector(
    (rs) => ambientTab(rs, { tab }).resource?.value
  );
  const sequence = useAppSelector((rs) => ambientTab(rs, { tab }).sequence);

  return (
    <TabProvider value={tab}>
      <div
        data-id={tab}
        data-url={url}
        data-resource={resource ?? null}
        className={classNames(
          "meat-tab",
          styles.tab,
          visible && ["visible", styles.visible]
        )}
      >
        <Meat visible={visible} sequence={sequence} />
      </div>
    </TabProvider>
  );
};

const Meats = () => {
  const dispatch = useAppDispatch();
  const store = useStore<RootState>();
  const currentId = useAppSelector((rs) => ambientNavigation(rs).tab);
  const openTabs = useAppSelector((rs) => ambientNavigation(rs).openTabs);

  // ctrl+shift click anywhere in a page shows the tab's state
  const onClick = (ev: React.MouseEvent<any>) => {
    if (ev.shiftKey && ev.ctrlKey) {
      const tabInstance = ambientWindState(store.getState()).tabInstances[
        currentId
      ];

      dispatch(
        actions.openModal(
          modals.exploreJson.make({
            wind: ambientWind(),
            title: "Tab information",
            message: "",
            widgetParams: {
              data: { tab: currentId, tabInstance },
            },
            fullscreen: true,
          })
        )
      );
    }
  };

  return (
    <div className={styles.meats} onClick={onClick}>
      <TitleBar tab={currentId} />
      {openTabs.map((tab) => (
        <MeatTabItem key={tab} tab={tab} visible={tab === currentId} />
      ))}
    </div>
  );
};

export default Meats;
