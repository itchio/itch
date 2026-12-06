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
import Page from "renderer/pages/common/Page";
import { MeatProps } from "renderer/scenes/HubScene/Meats/types";
import styles from "renderer/pages/NewTabPage/NewTabPage.module.css";
import { T } from "renderer/t";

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
      <a key={item.url} href={item.url} className={styles.item}>
        <ItemIcon item={item} />
        <span>{T(item.label)}</span>
      </a>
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
    <Page>
      <BrowserBar />
      <div className={styles.main}>
        <div className={styles.grid}>
          <Items items={newTabPrimaryItems} />
        </div>

        <div className={styles.grid}>
          <h2 className={styles.title}>{T(["new_tab.titles.buttons"])}</h2>
          <Items items={newTabSecondaryItems} />
        </div>
      </div>
    </Page>
  );
};

export default NewTabPage;
