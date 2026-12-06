import React from "react";
import classNames from "classnames";
import { Game } from "common/butlerd/messages";
import { GameCover } from "renderer/basics/Cover";
import StandardSaleRibbon from "renderer/pages/common/StandardSaleRibbon";
import { truncate } from "common/format/truncate";
import { Desc } from "renderer/pages/PageStyles/games";
import Filler from "renderer/basics/Filler";
import PlatformIcons from "renderer/basics/PlatformIcons";
import { urlForGame, ambientWind } from "common/util/navigation";
import { useAppDispatch } from "renderer/hooks/redux";
import { actions } from "common/actions";
import shared from "renderer/shared.module.css";
import styles from "renderer/pages/common/StandardGameCover.module.css";

//-----------------------------------
// Cover
//-----------------------------------

const baseWidth = 215;
const baseHeight = 170;

const coverFactor = 0.9;
// also written out in StandardGameCover.module.css
export const standardCoverWidth = baseWidth * coverFactor;
export const standardCoverHeight = baseHeight * coverFactor;

interface Props {
  game: Game | undefined;
  showInfo?: boolean;
  className?: string;
  showGifMarker?: boolean;
  disableLink?: boolean;
  /** see openGameContextMenu's forceOwned */
  forceOwned?: boolean;
  /** see openGameContextMenu's showAdoptInstall */
  showAdoptInstall?: boolean;
  /** see openGameContextMenu's showUploadBuild */
  showUploadBuild?: boolean;
  children?: JSX.Element | JSX.Element[];
}

const StandardGameCover = ({
  game,
  showInfo,
  className,
  children,
  showGifMarker = true,
  disableLink = false,
  // not for the DOM: only read by onContextMenu, but they must not
  // end up in restProps
  forceOwned,
  showAdoptInstall,
  showUploadBuild,
  ...restProps
}: Props) => {
  const dispatch = useAppDispatch();

  const onContextMenu = (ev: React.MouseEvent) => {
    if (!game) {
      return;
    }
    const { clientX, clientY } = ev;
    ev.preventDefault();
    // a parent with its own game menu (the browser context bar) would
    // otherwise pop a second native menu that closes this one
    ev.stopPropagation();
    dispatch(
      actions.openGameContextMenu({
        clientX,
        clientY,
        game,
        forceOwned,
        showAdoptInstall,
        showUploadBuild,
        wind: ambientWind(),
      })
    );
  };

  let coverContent: JSX.Element | null = null;

  if (game) {
    coverContent = (
      <>
        <GameCover game={game} showGifMarker={!showInfo && showGifMarker} />
        <StandardSaleRibbon game={game} />
        {showInfo ? (
          <div className={styles.info}>
            <div className={styles.darkBox}>
              <div className={classNames(shared.singleLine, styles.title)}>
                {game.title}
              </div>
              <Desc>{truncate(game.shortText ?? "", { length: 70 })}</Desc>
              <Filler />
              <PlatformIcons target={game} />
            </div>
          </div>
        ) : null}
      </>
    );

    if (!disableLink) {
      coverContent = <a href={urlForGame(game.id)}>{coverContent}</a>;
    }
  }

  return (
    <div
      {...restProps}
      className={classNames(
        styles.coverBox,
        className,
        showInfo && styles.showInfo
      )}
      onContextMenu={onContextMenu}
    >
      {coverContent}
      {children}
    </div>
  );
};

export default React.memo(StandardGameCover);
