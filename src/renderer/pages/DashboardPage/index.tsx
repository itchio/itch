import { actions } from "common/actions";
import * as messages from "common/butlerd/messages";
import urls from "common/constants/urls";
import { ambientTab } from "common/util/navigation";
import React from "react";
import { useAppSelector } from "renderer/hooks/redux";
import { useProfile } from "renderer/hooks/useProfile";
import { useTab } from "renderer/hooks/useTab";
import { FilterOption } from "renderer/pages/common/Filter";
import MoreMenuButton from "renderer/pages/common/MoreMenuButton";
import Page from "renderer/pages/common/Page";
import SearchControl from "renderer/pages/common/SearchControl";
import { SortOption } from "renderer/pages/common/Sort";
import {
  FilterGroup,
  FilterSpacer,
  SortsAndFilters,
} from "renderer/pages/common/SortsAndFilters";
import StandardMainAction from "renderer/pages/common/StandardMainAction";
import ProfileGameStats from "renderer/pages/DashboardPage/ProfileGameStats";
import { MeatProps } from "renderer/scenes/HubScene/Meats/types";
import makeGameSeries from "renderer/series/GameSeries";
import styled from "renderer/styles";
import { _ } from "renderer/t";

const ProfileGameSeries = makeGameSeries(messages.FetchProfileGames);

const ItemExtras = styled.div`
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 24px;
`;

const getRecord = ProfileGameSeries.getRecordCallback((pg) => pg.game);

const renderItemExtras = ProfileGameSeries.renderItemExtrasCallback((pg) => (
  <ItemExtras>
    <ProfileGameStats pg={pg} />
    <StandardMainAction game={pg.game} />
  </ItemExtras>
));

const renderMainFilters = () => (
  <>
    <SearchControl />
    <MoreMenuButton
      template={[
        {
          localizedLabel: ["browser.popout"],
          action: actions.openInExternalBrowser({ url: urls.dashboard }),
        },
      ]}
    />
  </>
);

const renderExtraFilters = () => (
  <SortsAndFilters>
    <FilterGroup>
      <SortOption sortBy="title" label={_("sort_by.games.title")} />
      <SortOption sortBy="views" label={_("sort_by.games.views")} />
      <SortOption sortBy="downloads" label={_("sort_by.games.downloads")} />
      <SortOption sortBy="purchases" label={_("sort_by.games.purchases")} />
    </FilterGroup>
    <FilterSpacer />
    <FilterGroup>
      <FilterOption
        optionKey="visibility"
        optionValue="published"
        label={_("filter_by.games.visibility.published")}
      />
      <FilterOption
        optionKey="visibility"
        optionValue="draft"
        label={_("filter_by.games.visibility.draft")}
      />
    </FilterGroup>
    <FilterSpacer />
    <FilterGroup>
      <FilterOption
        optionKey="paidStatus"
        optionValue="free"
        label={_("filter_by.games.paid_status.free")}
      />
      <FilterOption
        optionKey="paidStatus"
        optionValue="paid"
        label={_("filter_by.games.paid_status.paid")}
      />
    </FilterGroup>
  </SortsAndFilters>
);

const DashboardPage = (_props: MeatProps) => {
  const tab = useTab();
  const profile = useProfile();
  const query = useAppSelector((rs) => ambientTab(rs, { tab }).location?.query);

  return (
    <Page>
      <ProfileGameSeries
        label={_("sidebar.dashboard")}
        params={{
          profileId: profile.id,
          sortBy: query?.sortBy,
          reverse: query?.sortDir === "reverse",
          search: query?.search,
          filters: {
            visibility: query?.visibility,
            paidStatus: query?.paidStatus,
          },
        }}
        getRecord={getRecord}
        showUploadBuild
        renderMainFilters={renderMainFilters}
        renderExtraFilters={renderExtraFilters}
        renderItemExtras={renderItemExtras}
      />
    </Page>
  );
};

export default DashboardPage;
