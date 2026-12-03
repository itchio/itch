import React, { useEffect } from "react";
import Icon from "renderer/basics/Icon";
import { dispatchTabPageUpdate } from "renderer/helpers/tab-utils";
import { useAppDispatch } from "renderer/hooks/redux";
import { useTab } from "renderer/hooks/useTab";
import BrowserBar from "renderer/pages/BrowserPage/BrowserBar";
import {
  NewTabItem as NewTabItemData,
  newTabPrimaryItems,
  newTabSecondaryItems,
} from "renderer/pages/BrowserPage/newTabItems";
import { MeatProps } from "renderer/scenes/HubScene/Meats/types";
import styled, * as styles from "renderer/styles";
import { T } from "renderer/t";

const NewTabPageDiv = styled.div`
  ${styles.meat};
`;

const NewTabMain = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;

  overflow-y: auto;
`;

const NewTabGrid = styled.div`
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  justify-content: space-around;
  align-items: flex-start;
  align-content: flex-start;
  flex: 1;
  flex-shrink: 0;

  max-width: 960px;
  margin-top: 40px;
`;

const NewTabItem = styled.a`
  ${styles.clickable};

  color: ${(props) => props.theme.baseText};
  text-decoration: none;

  width: auto;
  flex-grow: 1;
  padding: 20px 10px;
  margin: 10px;
  display: flex;
  flex-direction: column;
  align-items: center;

  min-width: 160px;
  background: rgba(255, 255, 255, 0.1);
  ${styles.squircle("16px")};

  .icon {
    font-size: 70px;
    margin-bottom: 25px;
  }
`;

const Title = styled.h2`
  flex-basis: 100%;
  text-align: center;
  padding: 20px 0;
  font-size: ${(props) => props.theme.fontSizes.huge};
`;

const ItemIcon = ({ item }: { item: NewTabItemData }) => {
  if (item.iconComponent) {
    return <item.iconComponent />;
  }
  if (item.icon) {
    return <Icon icon={item.icon} />;
  }
  return null;
};

const Items = ({ items }: { items: NewTabItemData[] }) => (
  <>
    {items.map((item) => (
      <NewTabItem key={item.url} href={item.url}>
        <ItemIcon item={item} />
        <span>{T(item.label)}</span>
      </NewTabItem>
    ))}
  </>
);

const NewTabPage = (_props: MeatProps) => {
  const tab = useTab();
  const dispatch = useAppDispatch();

  useEffect(() => {
    dispatchTabPageUpdate({ tab, dispatch }, { label: ["sidebar.new_tab"] });
  }, []);

  return (
    <NewTabPageDiv>
      <BrowserBar />
      <NewTabMain>
        <NewTabGrid>
          <Items items={newTabPrimaryItems} />
        </NewTabGrid>

        <NewTabGrid>
          <Title>{T(["new_tab.titles.buttons"])}</Title>
          <Items items={newTabSecondaryItems} />
        </NewTabGrid>
      </NewTabMain>
    </NewTabPageDiv>
  );
};

export default NewTabPage;
