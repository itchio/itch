import * as messages from "common/butlerd/messages";
import { classificationFromQuery } from "common/helpers/classification-from-query";
import { ambientTab } from "common/util/navigation";
import React from "react";
import { useAppSelector } from "renderer/hooks/redux";
import { useProfile } from "renderer/hooks/useProfile";
import { useTab } from "renderer/hooks/useTab";
import CaveDescExtras from "renderer/pages/common/CaveDescExtras";
import CaveItemActions from "renderer/pages/common/CaveItemActions";
import {
  FilterGroupGameClassification,
  FilterGroupNeverPlayed,
} from "renderer/pages/common/CommonFilters";
import SearchControl from "renderer/pages/common/SearchControl";
import { SortOption } from "renderer/pages/common/Sort";
import {
  FilterGroup,
  FilterOptionIcon,
  FilterOptionLink,
  FilterSpacer,
  SortsAndFilters,
} from "renderer/pages/common/SortsAndFilters";
import { MeatProps } from "renderer/scenes/HubScene/Meats/types";
import makeGameSeries from "renderer/series/GameSeries";
import { T, _ } from "renderer/t";

const CaveGameSeries = makeGameSeries(messages.FetchCaves);

const getRecord = CaveGameSeries.getRecordCallback((cave) => cave.game);
const getKey = CaveGameSeries.getKeyCallback((cave) => cave.id);

const renderDescExtras = CaveGameSeries.renderItemExtrasCallback((cave) => (
  <CaveDescExtras cave={cave} />
));

const renderItemExtras = CaveGameSeries.renderItemExtrasCallback((cave) => (
  <CaveItemActions cave={cave} />
));

const renderMainFilters = () => <SearchControl />;

const renderExtraFilters = () => (
  <SortsAndFilters>
    <FilterGroup>
      <SortOption sortBy="title" label={_("sort_by.games.title")} />
      <SortOption
        sortBy="lastTouched"
        label={_("sort_by.games.last_touched")}
      />
      <SortOption sortBy="playTime" label={_("sort_by.games.play_time")} />
      <SortOption
        sortBy="installedSize"
        label={_("sort_by.games.size_on_disk")}
      />
      <SortOption
        sortBy="installedAt"
        label={_("sort_by.games.install_date")}
      />
    </FilterGroup>
    <FilterSpacer />
    <FilterGroupGameClassification />
    <FilterSpacer />
    <FilterGroupNeverPlayed />
    <FilterSpacer />
    <FilterGroup>
      <FilterOptionLink id="manage-install-locations" href="itch://locations">
        <FilterOptionIcon icon="cog" />
        {T(["install_locations.manage"])}
      </FilterOptionLink>
    </FilterGroup>
  </SortsAndFilters>
);

const InstalledPage = (_props: MeatProps) => {
  const tab = useTab();
  const profile = useProfile();
  const query = useAppSelector((rs) => ambientTab(rs, { tab }).location?.query);

  return (
    <CaveGameSeries
      label={_("sidebar.installed")}
      params={{
        sortBy: query?.sortBy,
        reverse: query?.sortDir === "reverse",
        filters: {
          classification: classificationFromQuery(query?.classification),
          neverPlayed: query?.neverPlayed === "true",
        },
        search: query?.search,
        profileId: profile.id,
      }}
      getRecord={getRecord}
      getKey={getKey}
      hideGameDetails
      renderDescExtras={renderDescExtras}
      renderItemExtras={renderItemExtras}
      renderMainFilters={renderMainFilters}
      renderExtraFilters={renderExtraFilters}
    />
  );
};

export default InstalledPage;
