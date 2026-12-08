import { actions } from "common/actions";
import * as messages from "common/butlerd/messages";
import { Game } from "common/butlerd/messages";
import getGameStatus, {
  GameStatus,
  withOwnedAccess,
} from "common/helpers/get-game-status";
import { ambientWind } from "common/util/navigation";
import classNames from "classnames";
import { useIntl } from "react-intl";
import React, { useEffect } from "react";
import Filler from "renderer/basics/Filler";
import GameStats from "renderer/basics/GameStats";
import IconButton from "renderer/basics/IconButton";
import PlaylistAddIcon from "renderer/basics/icons/PlaylistAddIcon";
import MainAction from "renderer/basics/MainAction";
import { useAppDispatch, useAppSelector } from "renderer/hooks/redux";
import { useButlerd } from "renderer/hooks/useButlerd";
import StandardGameCover from "renderer/pages/common/StandardGameCover";
import styles from "renderer/pages/BrowserPage/BrowserContext/BrowserContext.module.css";
import { TString, _ } from "renderer/t";

interface ContextProps {
  game: Game;
  status: GameStatus;
  owned: boolean;
}

const Context = ({ game, status, owned }: ContextProps) => {
  const dispatch = useAppDispatch();
  const intl = useIntl();

  const onContextMenu = (ev: React.MouseEvent<any>) => {
    ev.preventDefault();
    const { clientX, clientY } = ev;
    dispatch(
      actions.openGameContextMenu({
        wind: ambientWind(),
        game,
        forceOwned: owned,
        clientX,
        clientY,
      })
    );
  };

  return (
    <div
      className={styles.game}
      onContextMenu={onContextMenu}
      role="region"
      aria-label={TString(intl, ["browser.context.game"])}
    >
      <StandardGameCover
        className={styles.cover}
        game={game}
        showInfo={false}
        forceOwned={owned}
      />
      <GameStats game={game} status={status} />
      <Filler />
      <MainAction
        className={styles.mainAction}
        game={game}
        status={status}
        wide
      />
      <IconButton
        className={classNames("game-collections", styles.iconButton)}
        huge
        emphasized
        icon={<PlaylistAddIcon />}
        hint={_("collection.dialog.hint")}
        onClick={() =>
          dispatch(actions.openGameCollectionsDialog({ gameId: game.id }))
        }
      />
      <IconButton
        className={classNames("manage-game", styles.iconButton)}
        huge
        emphasized
        icon="cog"
        hint={_("game.manage")}
        onClick={() => dispatch(actions.manageGame({ game }))}
      />
    </div>
  );
};

// ownership can come from an owned bundle without a materialized
// download key, which commons (and thus getGameStatus) knows nothing
// about, so Fetch.GameOwnership is layered on top
const OwnershipContext = ({
  game,
  status,
  profileId,
}: {
  game: Game;
  status: GameStatus;
  profileId: number;
}) => {
  const { result } = useButlerd(messages.FetchGameOwnership, {
    profileId,
    gameId: game.id,
  });
  const owned = !!result?.owned;

  return (
    <Context
      game={game}
      status={owned ? withOwnedAccess(status) : status}
      owned={owned}
    />
  );
};

interface Props {
  game: Game;
}

const BrowserContextGame = ({ game }: Props) => {
  const dispatch = useAppDispatch();
  const status = useAppSelector((rs) => getGameStatus(rs, game));
  const profileId = useAppSelector((rs) => rs.profile.profile?.id);

  useEffect(() => {
    if (!status.operation && !status.update && status.cave) {
      // this logic is inferred from the onClick handler
      // defined in MainAction
      dispatch(
        actions.checkForGameUpdate({
          caveId: status.cave.id,
          suppressNotification: true,
        })
      );
    }
  }, []);

  if (!profileId) {
    return <Context game={game} status={status} owned={false} />;
  }
  return <OwnershipContext game={game} status={status} profileId={profileId} />;
};

export default BrowserContextGame;
