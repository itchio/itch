import { actions } from "common/actions";
import * as messages from "common/butlerd/messages";
import urls from "common/constants/urls";
import { ambientTab } from "common/util/navigation";
import React from "react";
import { useAppSelector } from "renderer/hooks/redux";
import { useProfile } from "renderer/hooks/useProfile";
import { useTab } from "renderer/hooks/useTab";
import modals from "renderer/modals";
import MoreMenuButton from "renderer/pages/common/MoreMenuButton";
import SearchControl from "renderer/pages/common/SearchControl";
import { SortOption } from "renderer/pages/common/Sort";
import {
  FilterGroup,
  SortsAndFilters,
} from "renderer/pages/common/SortsAndFilters";
import { MeatProps } from "renderer/scenes/HubScene/Meats/types";
import makeCollectionSeries from "renderer/series/CollectionSeries";
import styled, * as styles from "renderer/styles";
import { _ } from "renderer/t";

const ProfileCollectionsSeries = makeCollectionSeries(
  messages.FetchProfileCollections
);

const CollectionsDiv = styled.div`
  ${styles.meat};
`;

const getRecord = ProfileCollectionsSeries.getRecordCallback((c) => c);

const renderMainFilters = () => (
  <>
    <SearchControl />
    <MoreMenuButton
      template={[
        {
          localizedLabel: ["collection.menu.new"],
          action: actions.openModal(
            modals.editCollection.make({
              wind: "root",
              title: ["collection.edit.new_title"],
              message: "",
              widgetParams: {},
            })
          ),
        },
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
      <SortOption sortBy={"title"} label={_("sort_by.collections.title")} />
      <SortOption
        sortBy={"updatedAt"}
        label={_("sort_by.collections.updated_at")}
      />
    </FilterGroup>
  </SortsAndFilters>
);

const CollectionsPage = (_props: MeatProps) => {
  const tab = useTab();
  const profile = useProfile();
  const query = useAppSelector((rs) => ambientTab(rs, { tab }).location?.query);

  return (
    <CollectionsDiv className="collections-page">
      <ProfileCollectionsSeries
        label={_("sidebar.collections")}
        getRecord={getRecord}
        params={{
          profileId: profile.id,
          sortBy: query?.sortBy,
          reverse: query?.sortDir === "reverse",
          search: query?.search,
        }}
        renderMainFilters={renderMainFilters}
        renderExtraFilters={renderExtraFilters}
      />
    </CollectionsDiv>
  );
};

export default CollectionsPage;
