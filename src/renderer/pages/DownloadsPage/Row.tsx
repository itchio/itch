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
import React from "react";
import Button from "renderer/basics/Button";
import Cover from "renderer/basics/Cover";
import DownloadProgressSpan from "renderer/basics/DownloadProgressSpan";
import Filler from "renderer/basics/Filler";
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
import { T, _ } from "renderer/t";
import styles from "renderer/pages/DownloadsPage/Row.module.css";
import shared from "renderer/shared.module.css";

const RowTitle = ({ item }: { item: Download }) => (
  <Title className={classNames("control--title", styles.title)}>
    <a href={urlForGame(item.game.id)}>{item.game.title}</a>
  </Title>
);

const RowDetails = ({ item }: { item: Download }) => {
  const title = formatUploadTitle(item.upload);
  return (
    <div className={styles.details}>
      <UploadIcon upload={item.upload} />
      {/* text-overflow doesn't apply to bare text in a flex container */}
      <span className={shared.singleLine} title={title}>
        {title}
      </span>
    </div>
  );
};

const ErrorOrTimestamp = ({ item }: { item: Download }) => {
  const { error, finishedAt, reason } = item;

  if (!error) {
    const outcomeText = formatOutcome(reason);
    return (
      <div className={styles.status}>
        <TimeAgo date={finishedAt} />
        {outcomeText ? (
          <>
            {"—"}
            <span>{T(outcomeText)}</span>
          </>
        ) : null}
      </div>
    );
  }

  return (
    <div className={styles.error}>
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
            {"—"}
            <span>{T(reasonText)}</span>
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
      <div className={styles.stats}>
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
    <div className={styles.stats}>
      <RowTitle item={item} />
      <RowDetails item={item} />
      {first ? (
        <div className={styles.progress}>
          <div
            className={classNames(
              styles.progressInner,
              indeterminate && styles.indeterminate
            )}
            style={progressInnerStyle}
          />
        </div>
      ) : null}
      <div className={styles.status}>
        <OperationStatus item={item} operation={operation} first={first} />
        <Filler />
        {!operation.paused && first && eta != null && eta >= 0 && bps ? (
          <DownloadProgressSpan
            eta={eta}
            bps={bps}
            downloadsPaused={operation.paused}
          />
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
      <div className={styles.controls}>
        <Button label={T(["grid.item.view_details"])} onClick={onShowError} />
      </div>
    );
  }

  const showPrioritize = !item.finishedAt && !first;
  const showMainAction =
    !status.operation || status.operation.type !== OperationType.Download;

  return (
    <div className={styles.controls}>
      {showPrioritize ? (
        <IconButton
          big
          hint={_("grid.item.prioritize_download")}
          icon="caret-up"
          onClick={() => dispatch(actions.prioritizeDownload({ id }))}
        />
      ) : null}
      {showMainAction ? (
        <MainAction
          className={styles.mainAction}
          game={item.game}
          status={status}
          caveId={item.caveId}
        />
      ) : null}
      <IconButton
        big
        hintPosition="left"
        hint={_("grid.item.discard_download")}
        icon="cross"
        onClick={() => dispatch(actions.discardDownload({ id }))}
      />
    </div>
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

  // download-row-item and finished are for the integration tests
  const itemClasses = classNames(
    "download-row-item",
    styles.row,
    { finished },
    first && styles.first,
    status.operation && styles.hasOperation
  );

  return (
    <div
      className={itemClasses}
      data-game-id={game.id}
      onContextMenu={onCoverContextMenu}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      {first ? <SpeedChart /> : null}

      <Cover
        hover={hover}
        coverUrl={game.coverUrl}
        stillCoverUrl={game.stillCoverUrl}
        onClick={onNavigate}
        className={classNames(styles.cover, item.error && styles.hasError)}
      />
      <Stats item={item} status={status} first={first} finished={finished} />
      <RowControls item={item} status={status} first={first} />
    </div>
  );
};

export default React.memo(DownloadRow);
