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
import { filtersContainerHeight } from "renderer/basics/FiltersContainer";
import TitleBar from "renderer/basics/TitleBar";
import { useAppDispatch, useAppSelector } from "renderer/hooks/redux";
import modals from "renderer/modals";
import styled from "renderer/styles";
import Meat from "renderer/scenes/HubScene/Meats/Meat";
import { TabProvider } from "renderer/hooks/useTab";

const MeatContainer = styled.div`
  background: ${(props) => props.theme.meatBackground};
  overflow: hidden;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  position: relative;

  flex-shrink: 1;
  flex-grow: 1;
`;

const MeatTab = styled.div`
  position: absolute;
  top: ${filtersContainerHeight}px;
  right: 0;
  left: 0;
  bottom: 0;
  display: none;
  overflow: hidden;

  &.visible {
    display: flex;
  }
`;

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
      <MeatTab
        data-id={tab}
        data-url={url}
        data-resource={resource ?? null}
        className={classNames("meat-tab", { visible })}
      >
        <Meat visible={visible} sequence={sequence} />
      </MeatTab>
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
    <MeatContainer onClick={onClick}>
      <TitleBar tab={currentId} />
      {openTabs.map((tab) => (
        <MeatTabItem key={tab} tab={tab} visible={tab === currentId} />
      ))}
    </MeatContainer>
  );
};

export default Meats;
