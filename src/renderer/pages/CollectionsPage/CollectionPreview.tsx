import * as messages from "common/butlerd/messages";
import { Collection } from "common/butlerd/messages";
import { urlForCollection } from "common/util/navigation";
import React from "react";
import TimeAgo from "renderer/basics/TimeAgo";
import { useProfile } from "renderer/hooks/useProfile";
import {
  makeGameStripe,
  StripeInfo,
  StripeInfos,
} from "renderer/pages/common/GameStripe";
import { T } from "renderer/t";

const CollectionGameStripe = makeGameStripe(messages.FetchCollectionGames);

const getGame = CollectionGameStripe.getGameCallback((cg) => cg.game);

interface Props {
  coll: Collection;
}

const CollectionPreview = ({ coll }: Props) => {
  const profile = useProfile();

  return (
    <CollectionGameStripe
      title={coll.title}
      href={urlForCollection(coll.id)}
      params={{ profileId: profile.id, collectionId: coll.id }}
      renderTitleExtras={() => (
        <StripeInfos>
          <StripeInfo>
            {T(["collection.item_count", { itemCount: coll.gamesCount }])}
          </StripeInfo>
          <StripeInfo>
            {T(["collection.info.updated"])}
            <TimeAgo date={coll.updatedAt} />
          </StripeInfo>
        </StripeInfos>
      )}
      getGame={getGame}
    />
  );
};

export default React.memo(CollectionPreview);
