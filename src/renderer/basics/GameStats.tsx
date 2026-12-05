import { Game } from "common/butlerd/messages";
import { hasPlatforms } from "common/constants/platform-data";
import { formatPrice } from "common/format/price";
import { GameStatus } from "common/helpers/get-game-status";
import { actionForGame } from "common/util/action-for-game";
import React from "react";
import LastPlayed from "renderer/basics/LastPlayed";
import PlatformIcons from "renderer/basics/PlatformIcons";
import TimeAgo from "renderer/basics/TimeAgo";
import TotalPlaytime from "renderer/basics/TotalPlaytime";
import { T } from "renderer/t";
import shared from "renderer/shared.module.css";
import styles from "renderer/basics/GameStats.module.css";

interface Props {
  game: Game;
  status: GameStatus;
}

const GameStats = ({ game, status }: Props) => {
  const classification = game.classification || "game";

  const { cave, downloadKey } = status;
  const classAction = actionForGame(game, cave);

  if (cave) {
    return (
      <div className={styles.gameStats}>
        <div className={styles.title}>{game.title}</div>
        <TotalPlaytime game={game} cave={cave} />
        <LastPlayed game={game} cave={cave} />
      </div>
    );
  } else {
    // minPrice is omitted by butlerd when it's 0; missing means free
    const minPrice = game.minPrice ?? 0;
    const currency = "USD";
    const { sale } = game;
    const showPlatforms = classAction === "launch" && hasPlatforms(game);

    // TODO: break down into components, or functions at the very least
    return (
      <div className={styles.gameStats}>
        <div className={styles.title}>{game.title}</div>
        <div className={shared.singleLine}>
          {T([`usage_stats.description.${classification}`])}
          {showPlatforms ? (
            <span>
              {" "}
              {T([
                "usage_stats.description.platforms",
                {
                  platforms: (
                    <PlatformIcons
                      className={styles.platformIcons}
                      target={game}
                    />
                  ),
                },
              ])}
            </span>
          ) : null}
        </div>
        <div className={shared.singleLine}>
          {downloadKey
            ? T([
                "usage_stats.description.bought_time_ago",
                {
                  time_ago: <TimeAgo date={downloadKey.createdAt} />,
                },
              ])
            : minPrice > 0
            ? T([
                "usage_stats.description.price",
                {
                  price: sale ? (
                    <span>
                      <label
                        key="original-price"
                        className={styles.originalPrice}
                      >
                        {formatPrice(currency, minPrice)}
                      </label>
                      <label key="discounted-price">
                        {" "}
                        {formatPrice(
                          currency,
                          minPrice * (1 - sale.rate / 100)
                        )}
                      </label>
                    </span>
                  ) : (
                    <label>{formatPrice(currency, minPrice)}</label>
                  ),
                },
              ])
            : T(["usage_stats.description.free_download"])}
        </div>
      </div>
    );
  }
};

export default React.memo(GameStats);
