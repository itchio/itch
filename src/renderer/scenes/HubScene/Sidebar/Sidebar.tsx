import classNames from "classnames";
import { selectHasInFlightPush } from "common/reducers/upload";
import {
  ambientNavigation,
  ambientWind,
  ambientWindState,
} from "common/util/navigation";
import React from "react";
import Filler from "renderer/basics/Filler";
import Floater from "renderer/basics/Floater";
import Icon from "renderer/basics/Icon";
import IconButton from "renderer/basics/IconButton";
import { useAppDispatch, useAppSelector } from "renderer/hooks/redux";
import Logo from "renderer/scenes/HubScene/Sidebar/Logo";
import Search from "renderer/scenes/HubScene/Sidebar/Search";
import {
  SidebarHeading,
  SidebarSection,
} from "renderer/scenes/HubScene/Sidebar/styles";
import SortableTabList from "renderer/scenes/HubScene/Sidebar/SortableTabList";
import styled, * as styles from "renderer/styles";
import { T, _ } from "renderer/t";
import { actions } from "common/actions";
import { LocalizedString } from "common/types";
import { titleBarHeight } from "common/constants/windows";
import PrimeDownload from "renderer/scenes/HubScene/Sidebar/PrimeDownload";

const SidebarDiv = styled.div`
  width: 240px;
  background: ${(props) => props.theme.sidebarBackground};
  font-size: ${styles.fontSizes.sidebar};

  animation: ${styles.animations.enterLeft} 0.2s;

  padding-bottom: 8px;

  height: 100%;
  flex-grow: 0;
  flex-shrink: 0;

  display: flex;
  align-items: stretch;
  flex-direction: column;
`;

/*
 * When the system button layout puts native window controls on the left
 * (titlebar-area-x > 0), they float over the sidebar's top corner; reserve
 * a strip so they don't cover the logo. The * 9999 collapses the height to
 * either 0 or the full titleBarHeight, since CSS has no conditionals.
 */
const WindowControlsSpacer = styled.div`
  flex-shrink: 0;
  -webkit-app-region: drag;
  height: min(calc(env(titlebar-area-x, 0px) * 9999), ${titleBarHeight}px);
`;

const SidebarItems = styled.div`
  display: flex;
  align-items: stretch;
  flex-direction: column;

  overflow: hidden;

  &.no-shrink {
    flex-shrink: 0;
  }
`;

interface SidebarLinkProps {
  url: string;
  icon: string;
  label: LocalizedString;
  indicator?: JSX.Element | null;
}

const SidebarLink = ({ url, icon, label, indicator }: SidebarLinkProps) => {
  const active = useAppSelector((rs) => {
    const ti = ambientWindState(rs).tabInstances[ambientNavigation(rs).tab];
    return ti?.history[ti.currentIndex]?.url.startsWith(url) ?? false;
  });

  return (
    <SidebarSection>
      <a href={url} className={classNames({ active })}>
        <Icon icon={icon} /> {T(label)}
        {indicator ? (
          <span style={{ marginLeft: "auto" }}>{indicator}</span>
        ) : null}
      </a>
    </SidebarSection>
  );
};

const Tabs = () => {
  const dispatch = useAppDispatch();
  const tab = useAppSelector((rs) => ambientNavigation(rs).tab);
  const openTabs = useAppSelector((rs) => ambientNavigation(rs).openTabs);

  // the renderer store applies this right away, no local copy needed
  const onSortEnd = (oldIndex: number, newIndex: number) => {
    dispatch(
      actions.moveTab({
        wind: ambientWind(),
        before: oldIndex,
        after: newIndex,
      })
    );
  };

  return (
    <SidebarItems>
      <SidebarSection>
        <SidebarHeading>{T(["sidebar.category.tabs"])}</SidebarHeading>
        <Filler />
        <IconButton
          icon="delete"
          id="sidebar-close-all-tabs"
          hint={_("sidebar.close_all_tabs")}
          hintPosition="left"
          onClick={() =>
            dispatch(actions.closeAllTabs({ wind: ambientWind() }))
          }
        />
        <IconButton
          id="new-tab-icon"
          icon="plus"
          hint={_("sidebar.new_tab")}
          hintPosition="left"
          onClick={() => dispatch(actions.newTab({ wind: ambientWind() }))}
        />
      </SidebarSection>

      <SortableTabList
        items={openTabs}
        currentTab={tab}
        onSortEnd={onSortEnd}
      />
    </SidebarItems>
  );
};

const UploadLink = () => {
  const uploadActive = useAppSelector((rs) => selectHasInFlightPush(rs.upload));
  return (
    <SidebarLink
      url="itch://upload"
      icon="upload"
      label={["sidebar.upload"]}
      indicator={uploadActive ? <Floater tiny /> : null}
    />
  );
};

const Shortcuts = () => (
  <SidebarItems>
    <SidebarLink
      url="itch://featured"
      icon="earth"
      label={["sidebar.explore"]}
    />
    <SidebarLink
      url="itch://library"
      icon="heart-filled"
      label={["sidebar.library"]}
    />
    <SidebarLink
      url="itch://collections"
      icon="video_collection"
      label={["sidebar.collections"]}
    />
    <SidebarLink
      url="itch://dashboard"
      icon="archive"
      label={["sidebar.dashboard"]}
    />
    <UploadLink />
  </SidebarItems>
);

const Sidebar = () => {
  const enableTabs = useAppSelector((rs) => rs.preferences.enableTabs);

  return (
    <SidebarDiv id="sidebar" role="navigation">
      <WindowControlsSpacer />
      <Logo />

      <Search />

      {enableTabs ? <Tabs /> : <Shortcuts />}
      <div style={{ flexGrow: 1 }} />
      <PrimeDownload />
      <SidebarItems className="no-shrink">
        <SidebarLink
          url="itch://downloads"
          icon="download"
          label={["sidebar.downloads"]}
        />
        <SidebarLink
          url="itch://preferences"
          icon="cog"
          label={["sidebar.preferences"]}
        />
      </SidebarItems>
    </SidebarDiv>
  );
};

export default Sidebar;
