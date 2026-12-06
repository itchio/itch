import * as messages from "common/butlerd/messages";
import { BundleKey } from "common/butlerd/messages";
import { urlForBundle } from "common/util/navigation";
import React from "react";
import TimeAgo from "renderer/basics/TimeAgo";
import { useProfile } from "renderer/hooks/useProfile";
import {
  makeGameStripe,
  StripeInfo,
  StripeInfos,
} from "renderer/pages/common/GameStripe";
import { T } from "renderer/t";

const BundleGameStripe = makeGameStripe(messages.FetchBundleGames);

const getGame = BundleGameStripe.getGameCallback((bg) => bg.game);

interface Props {
  bundleKey: BundleKey;
}

const BundleStripe = ({ bundleKey }: Props) => {
  const profile = useProfile();
  const bundle = bundleKey.bundle;
  if (!bundle) {
    return null;
  }

  return (
    <BundleGameStripe
      title={bundle.title}
      href={urlForBundle(bundle.id)}
      params={{ profileId: profile.id, bundleId: bundle.id }}
      renderTitleExtras={() => (
        <StripeInfos>
          <StripeInfo>
            {T(["bundle.item_count", { itemCount: bundle.gamesCount }])}
          </StripeInfo>
          <StripeInfo>
            {T(["bundle.info.acquired"])}
            <TimeAgo date={bundleKey.createdAt} />
          </StripeInfo>
        </StripeInfos>
      )}
      getGame={getGame}
      forceOwned
    />
  );
};

export default React.memo(BundleStripe);
