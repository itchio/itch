import { actions } from "common/actions";
import { formatDurationAsMessage } from "common/format/datetime";
import { LocalizedString, MenuTemplate } from "common/types";
import { ambientWind, ambientWindState } from "common/util/navigation";
import uuid from "common/util/uuid";
import {
  getActiveDownload,
  getPendingDownloads,
} from "main/reactors/downloads/getters";
import React from "react";
import { useIntl } from "react-intl";
import { useAppDispatch, useAppSelector } from "renderer/hooks/redux";
import modals from "renderer/modals";
import Item from "renderer/scenes/HubScene/Sidebar/Item";

interface Props {
  tab: string;
  active: boolean;
  sortable?: boolean;
}

const Tab = ({ tab, active, sortable }: Props) => {
  const dispatch = useAppDispatch();
  const intl = useIntl();
  const tabInstance = useAppSelector(
    (rs) => ambientWindState(rs).tabInstances[tab]
  );
  const downloads = useAppSelector((rs) =>
    tab === "itch://downloads" ? rs.downloads : null
  );

  const onClose = () => {
    dispatch(actions.closeTab({ wind: ambientWind(), tab }));
  };

  const onContextMenu = (ev: React.MouseEvent<HTMLElement>) => {
    ev.preventDefault();
    const wind = ambientWind();

    const template: MenuTemplate = [];

    const url = tabInstance.location?.url;
    if (url) {
      template.push({
        localizedLabel: ["sidebar.duplicate_tab"],
        action: actions.tabOpened({
          wind,
          tab: uuid(),
          insertAfter: tab,
          url,
          resource: tabInstance.resource?.value,
        }),
      });
      template.push({ type: "separator" });
    }

    template.push({
      localizedLabel: ["sidebar.close_tab"],
      action: actions.closeTab({ wind, tab }),
    });
    template.push({
      localizedLabel: ["sidebar.close_other_tabs"],
      action: actions.closeOtherTabs({ wind, tab }),
    });
    template.push({
      localizedLabel: ["sidebar.close_tabs_below"],
      action: actions.closeTabsBelow({ wind, tab }),
    });

    dispatch(
      actions.popupContextMenu({
        wind,
        clientX: ev.clientX,
        clientY: ev.clientY,
        template,
      })
    );
  };

  const onExplore = () => {
    dispatch(
      actions.openModal(
        modals.exploreJson.make({
          wind: ambientWind(),
          title: "Tab information",
          message: "",
          widgetParams: {
            data: { tab, tabInstance },
          },
          fullscreen: true,
        })
      )
    );
  };

  const { status } = tabInstance;
  let icon = status?.icon ?? null;
  let count = 0;
  let progress: number | null = null;
  let sublabel: LocalizedString | null = null;

  if (downloads) {
    count = getPendingDownloads(downloads).length;
    const activeDownload = getActiveDownload(downloads);
    if (activeDownload) {
      const downloadProgress = downloads.progresses[activeDownload.id];
      if (downloads.paused) {
        icon = "stopwatch";
        sublabel = ["grid.item.downloads_paused"];
      } else if (downloadProgress && downloadProgress.eta) {
        progress = downloadProgress.progress;
        const formatted = formatDurationAsMessage(downloadProgress.eta);
        const humanDuration = intl.formatMessage(
          { id: formatted.id },
          formatted.values
        );
        sublabel = `${activeDownload.game.title} — ${humanDuration}`;
      }
    }
  }

  return (
    <Item
      tab={tab}
      url={tabInstance.location?.url ?? null}
      resource={tabInstance.resource?.value ?? null}
      label={status?.lazyLabel ?? null}
      icon={icon}
      active={active}
      count={count}
      progress={progress}
      sublabel={sublabel}
      loading={tabInstance.loading}
      onClick={() => dispatch(actions.tabFocused({ wind: ambientWind(), tab }))}
      onClose={sortable ? onClose : null}
      onContextMenu={onContextMenu}
      onExplore={onExplore}
    />
  );
};

export default React.memo(Tab);
