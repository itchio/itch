import classNames from "classnames";
import { actions } from "common/actions";
import { Download } from "common/butlerd/messages";
import { formatError, getDownloadError } from "common/format/errors";
import {
  formatOperation,
  formatOutcome,
  formatReason,
} from "common/format/operation";
import { formatUploadTitle } from "common/format/upload";
import getGameStatus, {
  GameStatus,
  Operation,
  OperationType,
} from "common/helpers/get-game-status";
import modals from "renderer/modals";
import { ambientWind, urlForGame } from "common/util/navigation";
import { lighten } from "polished";
import React from "react";
import Button from "renderer/basics/Button";
import Cover from "renderer/basics/Cover";
import DownloadProgressSpan from "renderer/basics/DownloadProgressSpan";
import IconButton from "renderer/basics/IconButton";
import LoadingCircle from "renderer/basics/LoadingCircle";
import MainAction from "renderer/basics/MainAction";
import TimeAgo from "renderer/basics/TimeAgo";
import UploadIcon from "renderer/basics/UploadIcon";
import { doesEventMeanBackground } from "renderer/helpers/whenClickNavigates";
import { useAppDispatch, useAppSelector } from "renderer/hooks/redux";
import { useHover } from "renderer/hooks/useHover";
import Chart from "renderer/pages/DownloadsPage/Chart";
import { Title } from "renderer/pages/PageStyles/games";
import * as styles from "renderer/styles";
import styled, { css } from "renderer/styles";
import { T, _ } from "renderer/t";

const TitleCompact = styled(Title)`
  font-size: ${(props) => props.theme.fontSizes.larger};
  padding-bottom: 0.2em;
`;

const DownloadRowDiv = styled.div`
  font-size: ${(props) => props.theme.fontSizes.large};
  position: relative;

  border: 1px solid transparent;
  transition: all 0.4s;

  background-color: ${(props) => props.theme.inputBackground};
  margin: 14px 0;

  &.first {
    padding-bottom: 4px;
  }

  &.has-operation {
    background-color: ${(props) => lighten(0.05, props.theme.inputBackground)};
    border-color: ${(props) => lighten(0.2, props.theme.inputBackground)};
  }

  display: flex;
  flex-direction: row;
  align-items: center;

  .stats {
    flex-grow: 1;
  }

  .stats--control {
    .control-title,
    .control--details {
      white-space: nowrap;
      max-width: 500px;
      text-overflow: ellipsis;
    }

    .control--details,
    .control--status {
      font-size: ${(props) => props.theme.fontSizes.baseText};

      display: flex;
      flex-direction: row;
      align-items: center;

      padding: 0.1em 0;
      padding-top: 0.4em;
    }

    .control--error {
      padding: 0.1em 0;
      line-height: 1.4;

      max-width: 500px;

      color: ${(props) => props.theme.baseColors.carnation};
    }

    .control--details {
      color: ${(props) => props.theme.secondaryText};
    }

    .progress {
      ${styles.progress};

      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      height: 4px;

      overflow: hidden;
      &,
      .progress-inner {
        border-radius: 5px;
      }
      .progress-inner.indeterminate {
        animation: ${styles.animations.horizontalIndeterminate} 2.4s ease-in-out
          infinite;
      }
    }
  }

  &:not(.first) {
    .progress {
      display: none;
    }
  }
`;

const Filler = styled.div`
  flex-grow: 1;
`;

const Spacer = styled.div`
  height: 1px;
  min-width: 8px;
`;

const coverFactor = 1.2;

const coverStyle = () => css`
  flex-shrink: 0;
  width: ${105 * coverFactor}px;
  height: ${80 * coverFactor}px;
  padding-bottom: 0;

  margin-right: 16px;
  box-shadow: 0 0 20px rgba(0, 0, 0, 0.4);
`;

const StyledCover = styled(Cover)`
  ${coverStyle()};

  &.hasError {
    filter: grayscale(100%);
  }
`;

const Controls = styled.div`
  display: flex;
  flex-direction: row;
  align-items: center;
  padding-left: 8px;
  padding-right: 8px;
`;

const RowTitle = ({ item }: { item: Download }) => (
  <>
    <TitleCompact className="control--title">
      <a href={urlForGame(item.game.id)}>{item.game.title}</a>
    </TitleCompact>
    <Filler />
  </>
);

const RowDetails = ({ item }: { item: Download }) => (
  <div className="control--details">
    <UploadIcon upload={item.upload} />
    <Spacer />
    {formatUploadTitle(item.upload)}
  </div>
);

const ErrorOrTimestamp = ({ item }: { item: Download }) => {
  const { error, finishedAt, reason } = item;

  if (!error) {
    const outcomeText = formatOutcome(reason);
    return (
      <div className="control--status">
        <TimeAgo date={finishedAt} />
        {outcomeText ? (
          <>
            <Spacer />
            {"—"}
            <Spacer />
            {T(outcomeText)}
          </>
        ) : null}
      </div>
    );
  }

  return (
    <div className="control--error">
      {T(["prompt.install_error.title"])}{" "}
      {T(formatError(getDownloadError(item)))}
    </div>
  );
};

interface OperationStatusProps {
  item: Download;
  operation: Operation;
  first?: boolean;
}

const OperationStatus = ({ item, operation, first }: OperationStatusProps) => {
  if (operation.paused || !first) {
    return <>{T(["grid.item.queued"])}</>;
  }

  if (operation.type === OperationType.Download) {
    const reasonText = formatReason(operation.reason);
    return (
      <>
        <TimeAgo
          before={T(["download.started"])}
          date={new Date(item.startedAt)}
        />
        {reasonText ? (
          <>
            <Spacer />
            {"—"}
            <Spacer />
            {T(reasonText)}
          </>
        ) : (
          ""
        )}
      </>
    );
  }

  return (
    <>
      <LoadingCircle progress={operation.progress ?? 0} />
      {T(formatOperation(operation))}
    </>
  );
};

interface StatsProps {
  item: Download;
  status: GameStatus;
  first?: boolean;
  finished?: boolean;
}

const Stats = ({ item, status, first, finished }: StatsProps) => {
  const downloadsPaused = useAppSelector((rs) => rs.downloads.paused);
  const { operation } = status;

  if (finished) {
    return (
      <div className="stats--control">
        <RowTitle item={item} />
        <RowDetails item={item} />
        <ErrorOrTimestamp item={item} />
      </div>
    );
  }

  if (!operation) {
    // unfinished rows always have a pending download, so getGameStatus
    // always finds an operation for them; this is unreachable
    return null;
  }

  // progress is null while a download exists but progress info
  // hasn't arrived yet; treat that as 0 like the renderer always has
  const progress = operation.progress ?? 0;
  const { bps, eta } = operation;

  const progressInnerStyle: React.CSSProperties = {};
  const positiveProgress = progress > 0;
  const hasNonDownloadTask = operation.type !== OperationType.Download;
  const indeterminate =
    (first || hasNonDownloadTask) && !downloadsPaused && !positiveProgress;
  if (indeterminate) {
    progressInnerStyle.width = `${100 / 3}%`;
  } else {
    progressInnerStyle.width = `${progress * 100}%`;
  }
  if (downloadsPaused) {
    progressInnerStyle.filter = "grayscale(100%)";
  }

  return (
    <div className="stats--control">
      <RowTitle item={item} />
      <RowDetails item={item} />
      <div className="progress">
        <div
          className={classNames("progress-inner", {
            indeterminate,
          })}
          style={progressInnerStyle}
        />
      </div>
      <div className="control--status">
        <OperationStatus item={item} operation={operation} first={first} />
        <Filler />
        {!operation.paused && first && eta != null && eta >= 0 && bps ? (
          <>
            <Spacer />
            <DownloadProgressSpan
              eta={eta}
              bps={bps}
              downloadsPaused={operation.paused}
            />
          </>
        ) : null}
      </div>
    </div>
  );
};

interface RowControlsProps {
  item: Download;
  status: GameStatus;
  first?: boolean;
}

const RowControls = ({ item, status, first }: RowControlsProps) => {
  const dispatch = useAppDispatch();
  const { id } = item;

  if (!status.operation && item.error) {
    const onShowError = (ev: React.MouseEvent<any>) => {
      ev.stopPropagation();
      dispatch(actions.showDownloadError({ id }));
    };

    return (
      <Controls>
        <Button label={T(["grid.item.view_details"])} onClick={onShowError} />
      </Controls>
    );
  }

  const showPrioritize = !item.finishedAt && !first;
  const showMainAction =
    !status.operation || status.operation.type !== OperationType.Download;

  return (
    <Controls>
      {showPrioritize ? (
        <IconButton
          big
          hint={_("grid.item.prioritize_download")}
          icon="caret-up"
          onClick={() => dispatch(actions.prioritizeDownload({ id }))}
        />
      ) : null}
      {showMainAction ? (
        <>
          <MainAction game={item.game} status={status} caveId={item.caveId} />
          <Spacer />
        </>
      ) : null}
      <IconButton
        big
        hintPosition="left"
        hint={_("grid.item.discard_download")}
        icon="cross"
        onClick={() => dispatch(actions.discardDownload({ id }))}
      />
    </Controls>
  );
};

// only the active download draws the chart, so only it has to follow speeds
const SpeedChart = () => {
  const speeds = useAppSelector((rs) => rs.downloads.speeds);
  return <Chart data={speeds} />;
};

interface Props {
  // TODO: first really means active, active really means !finished
  first?: boolean;
  finished?: boolean;
  item: Download;
}

const DownloadRow = ({ first, finished, item }: Props) => {
  const dispatch = useAppDispatch();
  const status = useAppSelector((rs) =>
    getGameStatus(rs, item.game, item.caveId)
  );
  const { hover, onMouseEnter, onMouseLeave } = useHover();
  const { game } = item;

  const onCoverContextMenu = (ev: React.MouseEvent<any>) => {
    ev.preventDefault();
    dispatch(
      actions.openGameContextMenu({
        game,
        wind: ambientWind(),
        clientX: ev.clientX,
        clientY: ev.pageY,
      })
    );
  };

  const onNavigate = (ev: React.MouseEvent<any>) => {
    if (ev.shiftKey && ev.ctrlKey) {
      dispatch(
        actions.openModal(
          modals.exploreJson.make({
            wind: "root",
            title: "Download data",
            message: "",
            widgetParams: {
              data: item,
            },
          })
        )
      );
      return;
    }

    dispatch(
      actions.navigate({
        wind: "root",
        url: urlForGame(game.id),
        background: doesEventMeanBackground(ev),
      })
    );
  };

  const itemClasses = classNames("download-row-item", {
    first,
    dimmed: !finished && !first,
    finished,
    ["has-operation"]: !!status.operation,
  });

  return (
    <DownloadRowDiv
      className={itemClasses}
      data-game-id={game.id}
      onContextMenu={onCoverContextMenu}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      {first ? <SpeedChart /> : null}

      <StyledCover
        hover={hover}
        coverUrl={game.coverUrl}
        stillCoverUrl={game.stillCoverUrl}
        gameId={game.id}
        onClick={onNavigate}
        className={classNames({ hasError: !!item.error })}
      />
      <div className="stats">
        <Stats item={item} status={status} first={first} finished={finished} />
      </div>
      <RowControls item={item} status={status} first={first} />
    </DownloadRowDiv>
  );
};

export default React.memo(DownloadRow);
