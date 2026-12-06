import React from "react";
import { Cave } from "common/butlerd/messages";
import TotalPlaytime from "renderer/basics/TotalPlaytime";
import LastPlayed from "renderer/basics/LastPlayed";
import GameStatusGetter from "renderer/basics/GameStatusGetter";
import { formatUploadTitle } from "common/format/upload";
import { FilterSpacer } from "renderer/pages/common/SortsAndFilters";
import { fileSize } from "common/format/filesize";
import { T } from "renderer/t";
import { GameStatus } from "common/helpers/get-game-status";
import styles from "renderer/pages/common/CaveDescExtras.module.css";

interface Props {
  cave: Cave;
}

const CaveDescExtras = ({ cave }: Props) => (
  <div className={styles.caveDescExtras}>
    <div className={styles.uploadTitle}>{formatUploadTitle(cave.upload)}</div>
    <FilterSpacer />
    {T([
      "install_location.property.size_on_disk",
      { size: fileSize(cave.installInfo.installedSize) },
    ])}
    <FilterSpacer />
    <GameStatusGetter
      game={cave.game}
      caveId={cave.id}
      render={(status: GameStatus) => (
        <>
          <TotalPlaytime game={cave.game} cave={status.cave} />
          <FilterSpacer />
          <LastPlayed game={cave.game} cave={status.cave} />
        </>
      )}
    />
  </div>
);

export default CaveDescExtras;
