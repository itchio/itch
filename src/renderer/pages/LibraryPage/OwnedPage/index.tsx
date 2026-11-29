import { actions } from "common/actions";
import * as messages from "common/butlerd/messages";
import urls from "common/constants/urls";
import { classificationFromQuery } from "common/helpers/classification-from-query";
import { ambientTab } from "common/util/navigation";
import React from "react";
import { useAppSelector } from "renderer/hooks/redux";
import { useProfile } from "renderer/hooks/useProfile";
import { useTab } from "renderer/hooks/useTab";
import {
  FilterGroupGameClassification,
  FilterGroupInstalled,
  FilterGroupPlatform,
} from "renderer/pages/common/CommonFilters";
import MoreMenuButton from "renderer/pages/common/MoreMenuButton";
import SearchControl from "renderer/pages/common/SearchControl";
import { SortOption } from "renderer/pages/common/Sort";
import {
  FilterGroup,
  FilterSpacer,
  SortsAndFilters,
} from "renderer/pages/common/SortsAndFilters";
import StandardMainAction from "renderer/pages/common/StandardMainAction";
import { MeatProps } from "renderer/scenes/HubScene/Meats/types";
import makeGameSeries from "renderer/series/GameSeries";
import { _ } from "renderer/t";

const OwnedSeries = makeGameSeries(messages.FetchProfileOwnedKeys);

const getRecord = OwnedSeries.getRecordCallback((dk) => dk.game);

const renderItemExtras = OwnedSeries.renderItemExtrasCallback((dk) => (
  <>{dk.game ? <StandardMainAction game={dk.game} /> : null}</>
));

const renderMainFilters = () => (
  <>
    <SearchControl />
    <MoreMenuButton
      template={[
        {
          localizedLabel: ["outlinks.manage_collections"],
          action: actions.openInExternalBrowser({
            url: urls.myCollections,
          }),
        },
      ]}
    />
  </>
);

const renderExtraFilters = () => (
  <SortsAndFilters>
    <FilterGroup>
      <SortOption
        sortBy={"acquiredAt"}
        label={_("sort_by.games.acquired_at")}
      />
      <SortOption sortBy={"title"} label={_("sort_by.games.title")} />
    </FilterGroup>
    <FilterSpacer />
    <FilterGroupInstalled />
    <FilterSpacer />
    <FilterGroupPlatform />
    <FilterSpacer />
    <FilterGroupGameClassification />
  </SortsAndFilters>
);

const OwnedPage = (_props: MeatProps) => {
  const tab = useTab();
  const profile = useProfile();
  const query = useAppSelector((rs) => ambientTab(rs, { tab }).location?.query);

  return (
    <OwnedSeries
      label={_("sidebar.owned")}
      params={{
        profileId: profile.id,
        sortBy: query?.sortBy,
        reverse: query?.sortDir === "reverse",
        search: query?.search,
        filters: {
          classification: classificationFromQuery(query?.classification),
          installed: query?.installed === "true",
          platform: query?.platform,
        },
      }}
      getRecord={getRecord}
      renderItemExtras={renderItemExtras}
      renderMainFilters={renderMainFilters}
      renderExtraFilters={renderExtraFilters}
    />
  );
};

export default OwnedPage;
