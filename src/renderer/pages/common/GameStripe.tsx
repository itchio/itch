import { RequestCreator } from "@itchio/butlerd";
import { Game } from "common/butlerd/messages";
import { LocalizedString } from "common/types";
import { ambientTab } from "common/util/navigation";
import { isNetworkError } from "common/util/net-errors";
import React from "react";
import ErrorState from "renderer/basics/ErrorState";
import Floater from "renderer/basics/Floater";
import { useAppSelector } from "renderer/hooks/redux";
import { useButlerd } from "renderer/hooks/useButlerd";
import { useTab } from "renderer/hooks/useTab";
import { Title, TitleBox } from "renderer/pages/PageStyles/games";
import { T } from "renderer/t";
import StandardGameCover from "renderer/pages/common/StandardGameCover";
import classNames from "classnames";
import styles from "renderer/pages/common/GameStripe.module.css";

interface FetchRes<Item> {
  items: Item[];
}

interface GenericProps<Params, Item> {
  title: LocalizedString;
  href: string;
  params: Params;
  renderTitleExtras?: () => JSX.Element | null;
  /** items without a game are skipped when rendering */
  getGame: (item: Item) => Game | undefined;
  /** every game in this stripe is owned (e.g. owned-bundle contents) */
  forceOwned?: boolean;

  linkId?: string; // useful for integration tests
}

const stripeLimit = 12;

const placeholders = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

interface StripeItemProps extends React.HTMLAttributes<HTMLDivElement> {
  game?: Game;
  forceOwned?: boolean;
}

const StripeItem = React.memo(
  ({ game, forceOwned, className, ...restProps }: StripeItemProps) => (
    <div {...restProps} className={classNames(styles.item, className)}>
      <StandardGameCover game={game} showInfo forceOwned={forceOwned} />
    </div>
  )
);

/** small facts shown next to a stripe's title, via renderTitleExtras */
export const StripeInfos = ({ children }: { children: React.ReactNode }) => (
  <div className={styles.infos}>{children}</div>
);

export const StripeInfo = ({ children }: { children: React.ReactNode }) => (
  <div className={styles.info}>{children}</div>
);

function identity<T>(t: T) {
  return t;
}

export function makeGameStripe<Params, Res extends FetchRes<any>>(
  rc: RequestCreator<Params, Res>
) {
  type Item = Res["items"][0];
  type Props = GenericProps<Params, Item>;

  const Stripe = ({
    title,
    href,
    params,
    renderTitleExtras,
    getGame,
    forceOwned,
    linkId,
  }: Props) => {
    const tab = useTab();
    const sequence = useAppSelector((rs) => ambientTab(rs, { tab }).sequence);
    const { loading, error, result } = useButlerd(
      rc,
      { ...(params as any), limit: stripeLimit },
      { sequence }
    );

    const items: Item[] = result?.items ?? [];
    const doneSet = new Set<number>();

    return (
      <>
        <TitleBox>
          <Title>
            <a id={linkId} href={href}>
              {T(title)}
            </a>
            {renderTitleExtras?.()}
          </Title>
        </TitleBox>
        {
          // a network error is not worth showing over cached items
          error && !(items.length > 0 && isNetworkError(error)) ? (
            <ErrorState error={error} />
          ) : null
        }
        <div className={styles.stripe}>
          {loading ? (
            <div className={styles.floaterContainer}>
              <Floater />
            </div>
          ) : null}
          <a className={styles.viewAll} href={href}>
            {T(["game_stripe.view_all"])}
          </a>
          {items.map((item) => {
            const game = getGame(item);
            if (!game || doneSet.has(game.id)) {
              return null;
            }
            doneSet.add(game.id);
            return (
              <StripeItem
                key={game.id}
                className="stripe--item"
                data-game-id={game.id}
                game={game}
                forceOwned={forceOwned}
              />
            );
          })}
          {placeholders.map((id) => (
            <StripeItem key={`empty-${id}`} />
          ))}
        </div>
      </>
    );
  };

  return Object.assign(React.memo(Stripe), {
    // only here to infer the item type at call sites
    getGameCallback: identity as (
      f: (item: Item) => Game | undefined
    ) => (item: Item) => Game | undefined,
  });
}
