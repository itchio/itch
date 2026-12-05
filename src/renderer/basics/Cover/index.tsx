import classNames from "classnames";
import React, { useState, useCallback } from "react";
import GifMarker from "renderer/basics/Cover/GifMarker";
import LoadingCircle from "renderer/basics/LoadingCircle";
import { HoverProps, useHover } from "renderer/hooks/useHover";
import { Subtract } from "common/types";
import SmartImage from "renderer/basics/Cover/SmartImage";
import { Game } from "common/butlerd/messages";
import styles from "renderer/basics/Cover/Cover.module.css";

interface Props extends HoverProps {
  showGifMarker?: boolean;
  coverUrl?: string;
  stillCoverUrl?: string;
  onClick?: React.MouseEventHandler<HTMLDivElement>;
  onContextMenu?: React.MouseEventHandler<HTMLDivElement>;
  className?: string;
  gameId: number;
  square?: boolean;
  alt?: string;
}

const Cover = ({
  showGifMarker = true,
  coverUrl,
  stillCoverUrl,
  hover,
  square,
  className,
  alt,
  gameId: _gameId,
  ...restProps
}: Props) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  // runs for every new src, so a failed gif doesn't hide the still cover
  const onLoadStart = useCallback(() => {
    setLoading(true);
    setError(false);
  }, []);
  const onLoadEnd = useCallback(() => setLoading(false), []);
  const onError = useCallback(() => {
    setLoading(false);
    setError(true);
  }, []);

  let gif = false;
  let url: string | null = null;

  if (coverUrl) {
    if (hover) {
      url = coverUrl;
    } else {
      if (stillCoverUrl) {
        gif = true;
        url = stillCoverUrl;
      } else {
        url = coverUrl;
      }
    }
  }

  return (
    <div
      {...restProps}
      className={classNames(styles.cover, className, square && styles.square)}
    >
      {gif && showGifMarker ? <GifMarker /> : null}
      {url ? (
        <SmartImage
          src={url}
          alt={alt}
          onLoadStart={onLoadStart}
          onLoadEnd={onLoadEnd}
          onError={onError}
          error={error}
        />
      ) : (
        <div style={{ background: "#323" }} />
      )}
      {hover && loading ? (
        <GifMarker label={<LoadingCircle progress={0.3} bare />} />
      ) : null}
    </div>
  );
};

const MemoizedCover = React.memo(Cover);
export default MemoizedCover;

export const HoverCover = (props: Subtract<Props, HoverProps>) => {
  const hoverProps = useHover();
  return <MemoizedCover {...props} {...hoverProps} />;
};

export const GameCover = ({
  game,
  showGifMarker,
}: {
  game: Game;
  showGifMarker?: boolean;
}) => {
  return (
    <HoverCover
      gameId={game.id}
      coverUrl={game.coverUrl}
      stillCoverUrl={game.stillCoverUrl}
      showGifMarker={showGifMarker}
      alt={game.title}
    />
  );
};
