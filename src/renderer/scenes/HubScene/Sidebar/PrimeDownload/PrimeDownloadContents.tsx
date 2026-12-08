import { actions } from "common/actions";
import * as messages from "common/butlerd/messages";
import { Game } from "common/butlerd/messages";
import { formatTask, taskIcon } from "common/format/operation";
import { ProgressInfo, TaskName } from "common/types";
import { ambientWind } from "common/util/navigation";
import React from "react";
import ErrorState from "renderer/basics/ErrorState";
import DownloadProgressSpan from "renderer/basics/DownloadProgressSpan";
import Icon from "renderer/basics/Icon";
import LoadingCircle from "renderer/basics/LoadingCircle";
import LoadingState from "renderer/basics/LoadingState";
import { rcall } from "renderer/butlerd/rcall";
import { doAsync } from "renderer/helpers/doAsync";
import { useAppDispatch, useAppSelector } from "renderer/hooks/redux";
import { useButlerd } from "renderer/hooks/useButlerd";
import { GameTitle } from "renderer/scenes/HubScene/Sidebar/PrimeDownload/GameTitle";
import { T } from "renderer/t";
import LastPlayed from "renderer/basics/LastPlayed";
import StandardGameCover from "renderer/pages/common/StandardGameCover";
import { getCaveSummary } from "common/butlerd/utils";
import classNames from "classnames";
import shared from "renderer/shared.module.css";
import styles from "./PrimeDownloadContents.module.css";

type Kind = "download" | "task" | "recent";

const CaveLastPlayed = ({ caveId, game }: { caveId: string; game: Game }) => {
  const profileId = useAppSelector((rs) => rs.profile.profile?.id);
  const { loading, error, result } = useButlerd(messages.FetchCave, {
    caveId,
    profileId,
  });

  if (loading && !result) {
    return <LoadingState />;
  }
  if (error) {
    return <ErrorState error={error} />;
  }
  if (!result?.cave) {
    return null;
  }
  return (
    <LastPlayed
      className={styles.lastPlayed}
      cave={getCaveSummary(result.cave)}
      game={game}
    />
  );
};

interface Props {
  game: Game;
  kind: Kind;
  taskName?: TaskName;
  caveId?: string | null;
  progress?: ProgressInfo | null;
}

const Progress = ({ game, taskName, caveId, progress }: Props) => {
  const downloadsPaused = useAppSelector((rs) => rs.downloads.paused);

  if (taskName) {
    return (
      <>
        <div className={styles.progress}>
          <Icon className={styles.icon} icon={taskIcon(taskName)} />
        </div>
        <div className={styles.titleBlock}>{T(formatTask(taskName))}</div>
      </>
    );
  }

  if (caveId) {
    return (
      <>
        <div className={styles.progress}>
          <Icon className={styles.icon} icon="play2" />
        </div>
        <div className={styles.titleBlock}>
          <CaveLastPlayed key={caveId} caveId={caveId} game={game} />
        </div>
      </>
    );
  }

  if (!progress) {
    return (
      <>
        <div className={styles.progress}>
          <Icon className={styles.icon} icon="stopwatch" />
        </div>
        <div className={styles.titleBlock}>{T(["grid.item.queued"])}</div>
      </>
    );
  }

  return (
    <>
      <div className={styles.progress}>
        <LoadingCircle progress={progress.progress} huge />
      </div>
      <div className={styles.titleBlock}>
        <DownloadProgressSpan {...progress} downloadsPaused={downloadsPaused} />
      </div>
    </>
  );
};

const PrimeDownloadContents = (props: Props) => {
  const { game, kind, taskName, caveId } = props;
  const dispatch = useAppDispatch();

  const onMainClick = () => {
    doAsync(async () => {
      if (kind === "task") {
        if (taskName === "launch") {
          dispatch(
            actions.forceCloseGameRequest({
              game,
              caveId: caveId ?? undefined,
            })
          );
        }
        return;
      }

      if (caveId) {
        try {
          const { cave } = await rcall(messages.FetchCave, {
            caveId,
          });
          if (cave) {
            dispatch(actions.queueLaunch({ cave }));
            return;
          }
        } catch {}
      }

      dispatch(
        actions.navigate({
          wind: ambientWind(),
          url: "itch://downloads",
        })
      );
    });
  };

  const onContextMenu = (ev: React.MouseEvent<any>) => {
    ev.preventDefault();
    const { clientX, clientY } = ev;
    dispatch(
      actions.openGameContextMenu({
        wind: ambientWind(),
        game,
        clientX,
        clientY,
      })
    );
  };

  return (
    <button
      type="button"
      className={classNames(shared.resetButton, styles.button)}
      onClick={onMainClick}
      onContextMenu={onContextMenu}
    >
      <StandardGameCover
        className={styles.cover}
        game={game}
        showGifMarker={false}
        disableLink
      >
        <div className={styles.overlay}>
          <div className={styles.titleBlock}>
            <GameTitle title={game.title} />
          </div>
          <Progress {...props} />
        </div>
      </StandardGameCover>
    </button>
  );
};

export default PrimeDownloadContents;
