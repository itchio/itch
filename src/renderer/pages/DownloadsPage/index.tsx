import { actions } from "common/actions";
import { Download } from "common/butlerd/messages";
import {
  getFinishedDownloads,
  getPendingDownloads,
} from "main/reactors/downloads/getters";
import React, { useEffect } from "react";
import Button from "renderer/basics/Button";
import EmptyState from "renderer/basics/EmptyState";
import Link from "renderer/basics/Link";
import LoadingCircle from "renderer/basics/LoadingCircle";
import { dispatchTabPageUpdate } from "renderer/helpers/tab-utils";
import { useAppDispatch, useAppSelector } from "renderer/hooks/redux";
import { useTab } from "renderer/hooks/useTab";
import { FilterSpacer } from "renderer/pages/common/SortsAndFilters";
import GameUpdateRow from "renderer/pages/DownloadsPage/GameUpdateRow";
import Row from "renderer/pages/DownloadsPage/Row";
import { Title } from "renderer/pages/PageStyles/games";
import { MeatProps } from "renderer/scenes/HubScene/Meats/types";
import styled, * as styles from "renderer/styles";
import { T, _ } from "renderer/t";

const PauseResumeButton = styled(Button)`
  min-width: 210px;
`;

const DownloadsDiv = styled.div`
  ${styles.meat};
`;

const DownloadsContentDiv = styled.div`
  overflow-y: auto;
  padding: 0 20px 20px 10px;
  padding-top: 15px;
  position: relative;

  .global-controls {
    float: right;
  }

  .section-bar {
    display: flex;
    flex-direction: row;
    align-items: center;
    margin: 20px 0 20px 10px;
    flex-shrink: 0;

    .spacer {
      height: 1px;
      width: 1em;
    }

    .filler {
      flex-grow: 1;
    }

    .clear {
      margin-left: 8px;
      ${styles.clickable};
    }
  }

  .game-actions .main-action {
    padding: 3px 10px;
  }
`;

const Controls = () => {
  const dispatch = useAppDispatch();
  const paused = useAppSelector((rs) => rs.downloads.paused);
  const onTogglePause = () => {
    dispatch(actions.setDownloadsPaused({ paused: !paused }));
  };

  return (
    <div className="global-controls">
      {paused ? (
        <PauseResumeButton icon="triangle-right" onClick={onTogglePause}>
          {T(["status.downloads.resume_downloads"])}
        </PauseResumeButton>
      ) : (
        <PauseResumeButton icon="pause" onClick={onTogglePause}>
          {T(["status.downloads.pause_downloads"])}
        </PauseResumeButton>
      )}
    </div>
  );
};

const FirstItem = ({ item }: { item: Download | undefined }) => {
  if (!item) {
    return null;
  }

  return (
    <>
      <div className="section-bar">
        <Title>{T(["status.downloads.category.active"])}</Title>
      </div>

      <Row key={item.id} item={item} first />
    </>
  );
};

const QueuedItems = ({ items }: { items: Download[] }) => {
  if (items.length === 0) {
    return null;
  }

  return (
    <>
      <div className="section-bar">
        <Title>{T(["status.downloads.category.queued"])}</Title>
      </div>
      {items.map((item) => (
        <Row key={item.id} item={item} />
      ))}
    </>
  );
};

const RecentActivity = ({ items }: { items: Download[] }) => {
  const dispatch = useAppDispatch();

  if (items.length === 0) {
    return null;
  }

  return (
    <>
      <div className="section-bar">
        <Title className="finished-header">
          {T(["status.downloads.category.recent_activity"])}
        </Title>
        <FilterSpacer />
        <Link
          className="downloads-clear-all"
          onClick={() => dispatch(actions.clearFinishedDownloads({}))}
        >
          {T(["status.downloads.clear_all_finished"])}
        </Link>
      </div>
      {items.map((item) => (
        <Row key={item.id} item={item} finished />
      ))}
    </>
  );
};

const Updates = () => {
  const dispatch = useAppDispatch();
  const updates = useAppSelector((rs) => rs.gameUpdates.updates);
  const checking = useAppSelector((rs) => rs.gameUpdates.checking);
  const progress = useAppSelector((rs) => rs.gameUpdates.progress);

  if (Object.keys(updates).length === 0 && !checking) {
    return null;
  }

  return (
    <>
      <div className="section-bar">
        <Title className="finished-header">
          <span>
            {T(["status.downloads.updates_available"])} (
            {Object.keys(updates).length})
          </span>
        </Title>
        <FilterSpacer />
        {Object.values(updates).some((update) => update.direct) ? (
          <Link
            label={T(["status.downloads.update_all"])}
            onClick={() => dispatch(actions.queueAllGameUpdates({}))}
          />
        ) : null}
        {checking ? (
          <>
            <div className="spacer" />
            <LoadingCircle progress={progress} />
          </>
        ) : null}
      </div>
      {Object.entries(updates).map(([k, update]) => (
        <GameUpdateRow key={k} update={update} />
      ))}
    </>
  );
};

const DownloadsPage = (_props: MeatProps) => {
  const tab = useTab();
  const dispatch = useAppDispatch();
  const items = useAppSelector((rs) => getPendingDownloads(rs.downloads));
  const finishedItems = useAppSelector((rs) =>
    getFinishedDownloads(rs.downloads)
  );
  const hasUpdates = useAppSelector(
    (rs) => Object.keys(rs.gameUpdates.updates).length > 0
  );
  const checkingUpdates = useAppSelector((rs) => rs.gameUpdates.checking);

  useEffect(() => {
    dispatchTabPageUpdate({ tab, dispatch }, { label: ["sidebar.downloads"] });
  }, []);

  const allEmpty =
    items.length === 0 &&
    finishedItems.length === 0 &&
    !hasUpdates &&
    !checkingUpdates;
  if (allEmpty) {
    return (
      <DownloadsDiv>
        <DownloadsContentDiv>
          <Controls />
          <EmptyState
            className="no-active-downloads"
            icon="download"
            bigText={_("status.downloads.no_active_downloads")}
            smallText={_("status.downloads.no_active_downloads_subtext")}
            buttonIcon="earth"
            buttonText={_("status.downloads.find_games_button")}
            buttonAction={() =>
              dispatch(
                actions.navigate({ wind: "root", url: "itch://featured" })
              )
            }
          />
        </DownloadsContentDiv>
      </DownloadsDiv>
    );
  }

  return (
    <DownloadsDiv>
      <DownloadsContentDiv>
        <Controls />
        <FirstItem item={items[0]} />
        <QueuedItems items={items.slice(1)} />
        <RecentActivity items={finishedItems} />
        <Updates />
      </DownloadsContentDiv>
    </DownloadsDiv>
  );
};

export default DownloadsPage;
