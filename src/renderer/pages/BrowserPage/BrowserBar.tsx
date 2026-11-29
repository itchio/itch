import { actions } from "common/actions";
import { ambientTab, ambientWind } from "common/util/navigation";
import React from "react";
import FiltersContainer from "renderer/basics/FiltersContainer";
import IconButton from "renderer/basics/IconButton";
import { useAppDispatch, useAppSelector } from "renderer/hooks/redux";
import { useTab } from "renderer/hooks/useTab";
import { _ } from "renderer/t";

const BrowserBar = () => {
  const tab = useTab();
  const dispatch = useAppDispatch();
  const url = useAppSelector((rs) => ambientTab(rs, { tab }).location?.url);
  const loading = useAppSelector((rs) => ambientTab(rs, { tab }).loading);

  const onMore = (ev: React.MouseEvent<HTMLElement>) => {
    if (!url) {
      // tab hasn't derived a location yet, nothing to act on
      return;
    }
    const { clientX, clientY } = ev;
    dispatch(
      actions.popupContextMenu({
        wind: ambientWind(),
        clientX,
        clientY,
        template: [
          {
            localizedLabel: ["browser.popout"],
            action: actions.openInExternalBrowser({
              url,
            }),
          },
          {
            type: "separator",
          },
          {
            localizedLabel: ["browser.open_devtools"],
            action: actions.openDevTools({
              wind: ambientWind(),
              tab,
            }),
          },
        ],
      })
    );
  };

  return (
    <FiltersContainer loading={!!loading}>
      <IconButton
        icon="more_vert"
        hint={_("browser.more_menu")}
        hintPosition="left"
        onClick={onMore}
      />
    </FiltersContainer>
  );
};

export default BrowserBar;
