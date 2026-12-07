import classNames from "classnames";
import { GameUpdate } from "common/butlerd/messages";
import { urlForGame } from "common/util/navigation";
import React from "react";
import Cover from "renderer/basics/Cover";
import Filler from "renderer/basics/Filler";
import Link from "renderer/basics/Link";
import TimeAgo from "renderer/basics/TimeAgo";
import { doesEventMeanBackground } from "renderer/helpers/whenClickNavigates";
import { useAppDispatch } from "renderer/hooks/redux";
import styles from "renderer/pages/DownloadsPage/GameUpdateRow.module.css";
import shared from "renderer/shared.module.css";
import { T } from "renderer/t";
import { actions } from "common/actions";
import { formatBuildVersionInfo } from "common/format/upload";

interface Props {
  update: GameUpdate;
}

const GameUpdateRow = ({ update }: Props) => {
  const dispatch = useAppDispatch();
  const { game } = update;
  const { upload, build } = update.choices[0];

  const updatedAt = build ? build.updatedAt : upload.updatedAt;
  const versionInfo = formatBuildVersionInfo(build);

  const onNavigate = (e: React.MouseEvent<any>) => {
    dispatch(
      actions.navigate({
        wind: "root",
        url: urlForGame(game.id),
        background: doesEventMeanBackground(e),
      })
    );
  };

  return (
    <div className={styles.row}>
      <div className={styles.cover}>
        <Cover
          coverUrl={game.coverUrl}
          stillCoverUrl={game.stillCoverUrl}
          showGifMarker={false}
          onClick={onNavigate}
          hover={false}
        />
      </div>
      <div className={styles.info}>
        <button
          type="button"
          className={classNames(shared.resetButton, styles.title)}
          onClick={onNavigate}
        >
          {game.title}
        </button>
        <div className={styles.version}>
          {versionInfo ? <>{versionInfo} — </> : null}
          <TimeAgo date={updatedAt} />
        </div>
      </div>
      <Filler />
      <div className={styles.controls}>
        <Link
          label={T([
            update.direct
              ? "pick_update_upload.buttons.update"
              : "pick_update_upload.buttons.select_update",
          ])}
          onClick={() => dispatch(actions.showGameUpdate({ update }))}
        />
      </div>
    </div>
  );
};

export default React.memo(GameUpdateRow);
