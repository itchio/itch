import { actions } from "common/actions";
import { Upload } from "common/butlerd/messages";
import { fileSize } from "common/format/filesize";
import { formatUploadTitle } from "common/format/upload";
import { ManageGameParams, ManageGameResponse } from "common/modals/types";
import { ambientWind } from "common/util/navigation";
import React from "react";
import Button from "renderer/basics/Button";
import Filler from "renderer/basics/Filler";
import LastPlayed from "renderer/basics/LastPlayed";
import TotalPlaytime from "renderer/basics/TotalPlaytime";
import UploadIcon from "renderer/basics/UploadIcon";
import { useAppDispatch } from "renderer/hooks/redux";
import { ModalWidgetDiv } from "renderer/modal-widgets/styles";
import { T } from "renderer/t";
import { ModalWidgetProps } from "common/modals";
import { getCaveSummary } from "common/butlerd/utils";
import classNames from "classnames";
import styles from "./ManageGame.module.css";

const UploadTitle = ({ upload }: { upload: Upload }) => (
  <>
    <UploadIcon upload={upload} />
    {formatUploadTitle(upload)}
  </>
);

type Props = ModalWidgetProps<ManageGameParams, ManageGameResponse>;

const ManageGame = ({ modal }: Props) => {
  const dispatch = useAppDispatch();
  const { game, caves } = modal.widgetParams;

  if (!caves || caves.length === 0) {
    return (
      <ModalWidgetDiv className={styles.manageGame}>
        <p>{T(["prompt.manage_game.not_installed"])}</p>
      </ModalWidgetDiv>
    );
  }

  const onManage = (caveId: string) => {
    dispatch(
      actions.closeModal({
        wind: ambientWind(),
        id: modal.id,
        action: actions.manageCave({ caveId, fromManageGame: true }),
      })
    );
  };

  return (
    <ModalWidgetDiv className={styles.manageGame}>
      <p>{T(["prompt.manage_game.installed_uploads"])}</p>

      <div className={styles.caves}>
        {caves.map((cave) => {
          const caveSummary = getCaveSummary(cave);

          return (
            <div className={styles.cave} key={cave.id}>
              <div className={styles.details}>
                <div className={styles.row}>
                  <div className={styles.title}>
                    <UploadTitle upload={cave.upload} />
                  </div>
                </div>
                <div className={classNames(styles.row, styles.smaller)}>
                  {cave.installInfo.installedSize ? (
                    <div className={styles.fileSize}>
                      {fileSize(cave.installInfo.installedSize)}
                    </div>
                  ) : null}
                  <LastPlayed game={game} cave={caveSummary} />
                  <TotalPlaytime game={game} cave={caveSummary} />
                </div>
              </div>
              <Filler />
              <div className={styles.actions}>
                <Button
                  className="manage-cave"
                  data-cave-id={cave.id}
                  icon="cog"
                  primary
                  onClick={() => onManage(cave.id)}
                >
                  {T(["grid.item.manage"])}
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </ModalWidgetDiv>
  );
};

export default ManageGame;
