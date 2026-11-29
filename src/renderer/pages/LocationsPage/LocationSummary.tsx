import { actions } from "common/actions";
import * as messages from "common/butlerd/messages";
import { InstallLocationSummary } from "common/butlerd/messages";
import { MenuTemplate } from "common/types";
import { ambientWind, urlForInstallLocation } from "common/util/navigation";
import React from "react";
import Filler from "renderer/basics/Filler";
import IconButton from "renderer/basics/IconButton";
import { useAppDispatch } from "renderer/hooks/redux";
import { makeGameStripe } from "renderer/pages/common/GameStripe";
import LocationSizeBar from "renderer/pages/LocationsPage/LocationSizeBar";
import { TitleBreak } from "renderer/pages/PageStyles/games";
import styled from "renderer/styles";
import { T, _ } from "renderer/t";
import { fileSize } from "common/format/filesize";

const LocationStripe = makeGameStripe(messages.FetchCaves);

const SizeTag = styled.div`
  margin-left: 1em;
  font-size: ${(props) => props.theme.fontSizes.baseText};
`;

const getGame = LocationStripe.getGameCallback((cave) => cave.game);

interface Props {
  location: InstallLocationSummary;
  numLocations: number;
}

const TitleExtras = ({ location, numLocations }: Props) => {
  const dispatch = useAppDispatch();

  let installedSize: string | undefined;
  if (location.sizeInfo && location.sizeInfo.installedSize > 0) {
    installedSize = fileSize(location.sizeInfo.installedSize);
  }

  const onMoreActions = (e: React.MouseEvent<any>) => {
    e.preventDefault();
    const mayDelete = numLocations > 1;

    const template: MenuTemplate = [];
    template.push({
      localizedLabel: ["preferences.install_location.navigate"],
      action: actions.navigate({
        wind: "root",
        url: urlForInstallLocation(location.id),
      }),
      id: "context--install-location-navigate",
    });

    if (mayDelete) {
      template.push({
        localizedLabel: ["preferences.install_location.delete"],
        action: actions.removeInstallLocation({ id: location.id }),
        id: "context--install-location-delete",
      });
    }

    dispatch(
      actions.popupContextMenu({
        wind: ambientWind(),
        clientX: e.clientX,
        clientY: e.clientY,
        template,
      })
    );
  };

  return (
    <>
      <SizeTag>
        {installedSize
          ? T(
              _("preferences.install_location.size_used_by_games", {
                installedSize,
              })
            )
          : T(_("preferences.install_location.empty"))}
      </SizeTag>
      <Filler />
      <TitleBreak />
      <LocationSizeBar location={location} />
      <IconButton icon="more_vert" onClick={onMoreActions} />
    </>
  );
};

const LocationSummary = ({ location, numLocations }: Props) => (
  <LocationStripe
    title={`${location.path}`}
    renderTitleExtras={() => (
      <TitleExtras location={location} numLocations={numLocations} />
    )}
    params={{
      filters: {
        installLocationId: location.id,
      },
    }}
    href={`itch://locations/${location.id}`}
    getGame={getGame}
  />
);

export default React.memo(LocationSummary);
