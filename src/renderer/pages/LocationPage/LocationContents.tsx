import { actions } from "common/actions";
import * as messages from "common/butlerd/messages";
import { InstallLocationSummary } from "common/butlerd/messages";
import { fileSize } from "common/format/filesize";
import { showInExplorerString } from "common/format/show-in-explorer";
import { ambientTab } from "common/util/navigation";
import React from "react";
import Link from "renderer/basics/Link";
import { useAppDispatch, useAppSelector } from "renderer/hooks/redux";
import { useProfile } from "renderer/hooks/useProfile";
import { useTab } from "renderer/hooks/useTab";
import CaveDescExtras from "renderer/pages/common/CaveDescExtras";
import CaveItemActions from "renderer/pages/common/CaveItemActions";
import { FilterGroupNeverPlayed } from "renderer/pages/common/CommonFilters";
import { SortOption } from "renderer/pages/common/Sort";
import {
  FilterGroup,
  FilterSpacer,
  SortsAndFilters,
} from "renderer/pages/common/SortsAndFilters";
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

const renderExtraFilters = () => (
  <SortsAndFilters>
    <FilterGroup>
      <SortOption sortBy={"title"} label={_("sort_by.games.title")} />
      <SortOption
        sortBy={"lastTouched"}
        label={_("sort_by.games.last_touched")}
      />
      <SortOption sortBy={"playTime"} label={_("sort_by.games.play_time")} />
      <SortOption
        sortBy={"installedSize"}
        label={_("sort_by.games.size_on_disk")}
      />
      <SortOption
        sortBy={"installedAt"}
        label={_("sort_by.games.install_date")}
      />
    </FilterGroup>
    <FilterSpacer />
    <FilterGroupNeverPlayed />
  </SortsAndFilters>
);

const LocationInfo = ({ location }: { location: InstallLocationSummary }) => {
  const dispatch = useAppDispatch();
  return (
    <>
      {location.sizeInfo ? (
        <div className="info">
          {T([
            "install_location.property.size_on_disk",
            { size: fileSize(location.sizeInfo.installedSize) },
          ])}
        </div>
      ) : null}
      &nbsp; &nbsp;
      <Link
        label={T(showInExplorerString())}
        onClick={() =>
          dispatch(actions.browseInstallLocation({ id: location.id }))
        }
      />
    </>
  );
};

const LocationSeries = ({ location }: { location: InstallLocationSummary }) => {
  const tab = useTab();
  const profile = useProfile();
  const query = useAppSelector((rs) => ambientTab(rs, { tab }).location?.query);

  return (
    <CaveGameSeries
      params={{
        filters: {
          installLocationId: location.id,
          neverPlayed: query?.neverPlayed === "true",
        },
        sortBy: query?.sortBy,
        reverse: query?.sortDir === "reverse",
        profileId: profile.id,
      }}
      getRecord={getRecord}
      getKey={getKey}
      hideGameDetails
      renderMainFilters={() => <LocationInfo location={location} />}
      renderExtraFilters={renderExtraFilters}
      renderDescExtras={renderDescExtras}
      renderItemExtras={renderItemExtras}
    />
  );
};

interface Props {
  location: InstallLocationSummary | null;
}

const LocationContents = ({ location }: Props) => {
  if (!location) {
    return <>{T(["install_location.not_found"])}</>;
  }
  return <LocationSeries location={location} />;
};

export default LocationContents;
