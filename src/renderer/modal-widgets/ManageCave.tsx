import { actions } from "common/actions";
import { Upload } from "common/butlerd/messages";
import { fileSize } from "common/format/filesize";
import { showInExplorerString } from "common/format/show-in-explorer";
import {
  formatUploadTitle,
  formatBuildVersionInfo,
} from "common/format/upload";
import { ManageCaveParams, ManageCaveResponse } from "common/modals/types";
import { actionForGame } from "common/util/action-for-game";
import { ambientWind } from "common/util/navigation";
import React from "react";
import Button from "renderer/basics/Button";
import Cover from "renderer/basics/Cover";
import Icon from "renderer/basics/Icon";
import LastPlayed from "renderer/basics/LastPlayed";
import TimeAgo from "renderer/basics/TimeAgo";
import TotalPlaytime from "renderer/basics/TotalPlaytime";
import UploadIcon from "renderer/basics/UploadIcon";
import { useAppDispatch } from "renderer/hooks/redux";
import CaveLaunchSettings from "renderer/modal-widgets/CaveLaunchSettings";
import { ModalWidgetDiv } from "renderer/modal-widgets/styles";
import { T } from "renderer/t";
import { ModalWidgetProps } from "common/modals";
import { ModalButtons, ModalButtonSpacer } from "renderer/basics/modal-styles";
import Filler from "renderer/basics/Filler";
import { getCaveSummary } from "common/butlerd/utils";
import styles from "./ManageCave.module.css";

const UploadTitle = ({ upload }: { upload: Upload }) => (
  <>
    <UploadIcon upload={upload} />
    {formatUploadTitle(upload)}
  </>
);

type Props = ModalWidgetProps<ManageCaveParams, ManageCaveResponse>;

const ManageCave = ({ modal }: Props) => {
  const dispatch = useAppDispatch();
  const { cave, fromManageGame } = modal.widgetParams;
  const { game } = cave;
  const caveId = cave.id;

  // closes the dialog, then does something with the install
  const closeAnd = (
    action: Parameters<typeof actions.closeModal>[0]["action"]
  ) => {
    dispatch(actions.closeModal({ wind: ambientWind(), id: modal.id, action }));
  };

  const onSwitchVersion = () =>
    closeAnd(actions.switchVersionCaveRequest({ cave }));
  const onUninstall = () => closeAnd(actions.queueCaveUninstall({ caveId }));
  const onReinstall = () => closeAnd(actions.queueCaveReinstall({ caveId }));
  const onUpdateCheck = () =>
    closeAnd(
      actions.checkForGameUpdate({ caveId, suppressNotification: false })
    );

  const onClose = () => {
    dispatch(actions.closeModal({ wind: modal.wind, id: modal.id }));
  };

  const onBack = () => {
    dispatch(
      actions.closeModal({
        wind: modal.wind,
        id: modal.id,
        action: actions.manageGame({ game }),
      })
    );
  };

  const onExplore = () => {
    dispatch(actions.exploreCave({ caveId }));
  };

  const u = cave.upload;
  const caveSummary = getCaveSummary(cave);
  const hasLastPlayed = Boolean(caveSummary.interaction?.lastRunAt);
  // mirrors what TotalPlaytime renders — without this the grid would show a
  // stopwatch icon with nothing next to it for a game that's never been played
  const hasPlaytime =
    (caveSummary.interaction?.secondsRun ?? 0) > 0 &&
    actionForGame(game, caveSummary) === "launch";
  return (
    <ModalWidgetDiv className={styles.manageCave}>
      {/* the dialog host reuses this widget when another install's dialog
          takes over, the key gives its launch settings a fresh start */}
      <div className={styles.cave} key={cave.id}>
        <div className={styles.header}>
          <div className={styles.details}>
            <div className={styles.title}>
              <UploadTitle upload={u} />
            </div>
            {cave.build ? (
              <div className={styles.build}>
                <div className={styles.buildFact}>
                  <Icon icon="pin" />
                  {formatBuildVersionInfo(cave.build)}
                  <TimeAgo date={cave.build.createdAt} />
                </div>
                <div className={styles.buildFact}>
                  <Icon icon="checkmark" />
                  <span>
                    {T(["table.column.powered_by"])}
                    &nbsp;
                    <a target="_popout" href="https://itch.io/docs/butler/">
                      butler
                    </a>
                  </span>
                </div>
              </div>
            ) : null}
            <div className={styles.meta}>
              <div className={styles.metaItem}>
                <Icon icon="tag" />
                <span>
                  {T(["table.column.published"])}{" "}
                  {u ? <TimeAgo date={u.createdAt} /> : null}
                </span>
              </div>
              <div className={styles.metaItem}>
                <Icon icon="install" />
                <span>
                  {T(["table.column.installed"])}{" "}
                  <TimeAgo date={cave.stats.installedAt} />
                </span>
              </div>
              {hasLastPlayed ? (
                <div className={styles.metaItem}>
                  <Icon icon="history" />
                  <LastPlayed game={game} cave={caveSummary} />
                </div>
              ) : null}
              {hasPlaytime ? (
                <div className={styles.metaItem}>
                  <Icon icon="stopwatch" />
                  <TotalPlaytime game={game} cave={caveSummary} />
                </div>
              ) : null}
            </div>
          </div>
          <div className={styles.cover}>
            <Cover
              hover={false}
              gameId={game.id}
              coverUrl={game.coverUrl}
              stillCoverUrl={game.stillCoverUrl}
            />
          </div>
        </div>
        <div className={styles.quickActions}>
          <button
            className={styles.quickAction}
            type="button"
            onClick={onExplore}
          >
            <Icon className={styles.quickActionIcon} icon="folder-open" />
            <div className={styles.quickActionLabel}>
              <div className={styles.quickActionTitle}>
                {T(showInExplorerString())}
              </div>
              <div className={styles.quickActionSubtitle}>
                {cave.installInfo.installFolder}
                {cave.installInfo.installedSize ? (
                  <>
                    {" · "}
                    {fileSize(cave.installInfo.installedSize)}
                  </>
                ) : null}
              </div>
            </div>
          </button>
          <button
            className={styles.quickAction}
            type="button"
            onClick={onUpdateCheck}
          >
            <Icon className={styles.quickActionIcon} icon="repeat" />
            <div className={styles.quickActionLabel}>
              <div className={styles.quickActionTitle}>
                {T(["grid.item.check_for_update"])}
              </div>
            </div>
          </button>

          {u && u.channelName !== "" ? (
            <button
              className={styles.quickAction}
              type="button"
              onClick={onSwitchVersion}
            >
              <Icon className={styles.quickActionIcon} icon="shuffle" />
              <div className={styles.quickActionLabel}>
                <div className={styles.quickActionTitle}>
                  {T(["grid.item.revert_to_version"])}
                </div>
              </div>
            </button>
          ) : null}
        </div>
        <CaveLaunchSettings caveId={cave.id} />
        <ModalButtons>
          {fromManageGame ? (
            <Button icon="arrow-left" onClick={onBack}>
              {T(["prompt.action.back"])}
            </Button>
          ) : (
            <Button onClick={onClose}>{T(["prompt.action.close"])}</Button>
          )}
          <Filler />
          <Button
            icon="repeat"
            onClick={onReinstall}
            className="manage-reinstall"
          >
            {T(["prompt.uninstall.reinstall"])}
          </Button>
          <ModalButtonSpacer />
          <Button
            icon="uninstall"
            onClick={onUninstall}
            className="manage-uninstall"
          >
            {T(["prompt.uninstall.uninstall"])}
          </Button>
        </ModalButtons>
      </div>
    </ModalWidgetDiv>
  );
};

export default ManageCave;
