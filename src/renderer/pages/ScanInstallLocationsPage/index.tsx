import { getErrorStack } from "common/butlerd/errors";
import { actions } from "common/actions";
import * as messages from "common/butlerd/messages";
import { Game } from "common/butlerd/messages";
import { ambientWind } from "common/util/navigation";
import { paths } from "renderer/bridge";
import React, { useEffect, useRef, useState } from "react";
import Button from "renderer/basics/Button";
import Filler from "renderer/basics/Filler";
import Link from "renderer/basics/Link";
import LoadingCircle from "renderer/basics/LoadingCircle";
import { ModalButtons } from "renderer/basics/modal-styles";
import { rcall } from "renderer/butlerd/rcall";
import { doAsync } from "renderer/helpers/doAsync";
import { dispatchTabPageUpdate } from "renderer/helpers/tab-utils";
import { useAppDispatch } from "renderer/hooks/redux";
import { useTab } from "renderer/hooks/useTab";
import { rendererLogger } from "renderer/logger";
import Log from "renderer/pages/AppLogPage/Log";
import Page from "renderer/pages/common/Page";
import { FilterSpacer } from "renderer/pages/common/SortsAndFilters";
import StandardGameCover from "renderer/pages/common/StandardGameCover";
import StandardGameDesc from "renderer/pages/common/StandardGameDesc";
import { Box, BoxInner } from "renderer/pages/PageStyles/boxes";
import { MeatProps } from "renderer/scenes/HubScene/Meats/types";
import { T, _ } from "renderer/t";
import { recordingLogger } from "common/logger";
import { hookLogging, onNotification, onRequest } from "common/helpers/bridge";
import styles from "renderer/pages/ScanInstallLocationsPage/ScanInstallLocationsPage.module.css";

enum Stage {
  Scanning,
  NeedConfirm,
  Done,
}

const Scanning = ({
  game,
  progress,
}: {
  /** undefined until the scan yields its first game */
  game: Game | undefined;
  progress: number;
}) => (
  <>
    <div className={styles.section}>
      <Box className={styles.wideBox}>
        <BoxInner>
          <StandardGameCover game={game} />
          <FilterSpacer />
          <StandardGameDesc game={game} />
          <FilterSpacer />
        </BoxInner>
      </Box>
    </div>
    <Filler />
    <div className={styles.section}>
      <LoadingCircle wide progress={progress} />
      <FilterSpacer />
      {T(_("preferences.scan_install_locations.looking_for_games"))}
    </div>
  </>
);

const NeedConfirm = ({ games }: { games: Game[] }) => (
  <div className={styles.confirm}>
    <p>{T(_("preferences.scan_install_locations.message"))}</p>
    <ul className={styles.games}>
      {games.map((g) => (
        <li key={g.id}>
          <StandardGameCover
            className={styles.tinyCover}
            game={g}
            showGifMarker={false}
          />
          <span>{g.title}</span>
        </li>
      ))}
    </ul>
    <Filler />
  </div>
);

const Done = ({
  didImport,
  numItems,
  log,
}: {
  didImport: boolean;
  numItems: number;
  log: string;
}) => {
  const [showLog, setShowLog] = useState(false);

  return (
    <div className={styles.done}>
      {didImport ? (
        <p>
          {T(
            _("preferences.scan_install_locations.items_imported", {
              numImportedItems: numItems,
            })
          )}
        </p>
      ) : (
        <p>{T(_("preferences.scan_install_locations.no_items_found"))}</p>
      )}
      {showLog ? (
        <Log fill log={log} />
      ) : (
        <Link
          label={T(_("grid.item.view_details"))}
          onClick={() => setShowLog(true)}
        />
      )}
    </div>
  );
};

const ScanInstallLocations = (_props: MeatProps) => {
  const tab = useTab();
  const dispatch = useAppDispatch();

  const [stage, setStage] = useState(Stage.Scanning);
  const [progress, setProgress] = useState(0);
  const [games, setGames] = useState<Game[]>([]);
  const [numItems, setNumItems] = useState(0);
  const [didImport, setDidImport] = useState(false);
  const [log, setLog] = useState("");

  // set once the confirm-import prompt is shown
  const confirm = useRef<{
    resolve: () => void;
    reject: (e: Error) => void;
  } | null>(null);

  const onClose = () => {
    dispatch(actions.closeWind({ wind: ambientWind() }));
  };

  useEffect(() => {
    dispatchTabPageUpdate(
      { tab, dispatch },
      { label: ["preferences.scan_install_locations"] }
    );

    let closed = false;

    doAsync(async () => {
      let imported = false;
      const logger = recordingLogger(rendererLogger);
      try {
        // investigate
        const { numImportedItems } = await rcall(
          messages.InstallLocationsScan,
          { legacyMarketPath: paths.legacyMarketPath() },
          [
            hookLogging(logger),
            onNotification(messages.Progress.__method, async ({ progress }) => {
              setProgress(progress);
            }),
            onNotification(
              messages.InstallLocationsScanYield.__method,
              async ({ game }) => {
                setGames((games) => [...games, game]);
              }
            ),
            onRequest(
              messages.InstallLocationsScanConfirmImport.__method,
              async ({ numItems }) => {
                if (closed) {
                  return { confirm: false };
                }
                setNumItems(numItems);
                setStage(Stage.NeedConfirm);
                const confirmPromise = new Promise<void>((resolve, reject) => {
                  confirm.current = { resolve, reject };
                });
                try {
                  await confirmPromise;
                  imported = true;
                  setDidImport(true);
                  return { confirm: true };
                } catch (e) {
                  logger.warn(`While importing games: ${getErrorStack(e)}`);
                }
                return { confirm: false };
              }
            ),
          ]
        );
        setNumItems(numImportedItems);
      } finally {
        setLog(logger.getLog());
        setStage(Stage.Done);
        dispatch(actions.newItemsImported({}));
        if (imported) {
          onClose();
        }
      }
    });

    return () => {
      closed = true;
      confirm.current?.reject(new Error("closed!"));
    };
  }, []);

  return (
    <Page className={styles.page}>
      <Filler />
      {stage === Stage.Scanning ? (
        <Scanning game={games[games.length - 1]} progress={progress} />
      ) : stage === Stage.NeedConfirm ? (
        <NeedConfirm games={games} />
      ) : (
        <Done didImport={didImport} numItems={numItems} log={log} />
      )}
      <Filler />
      <ModalButtons>
        <Button label={T(_("prompt.action.cancel"))} onClick={onClose} />
        <Filler />
        {stage === Stage.Scanning ? (
          <Button label={T(_("prompt.action.continue"))} disabled />
        ) : stage === Stage.NeedConfirm ? (
          <Button
            icon="plus"
            label={T(
              _("preferences.scan_install_locations.import_items", { numItems })
            )}
            onClick={() => confirm.current?.resolve()}
          />
        ) : (
          <Button label={T(_("prompt.action.close"))} onClick={onClose} />
        )}
      </ModalButtons>
    </Page>
  );
};

export default ScanInstallLocations;
