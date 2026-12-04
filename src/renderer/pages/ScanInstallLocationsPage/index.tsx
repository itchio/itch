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
import StandardGameCover, {
  standardCoverHeight,
  standardCoverWidth,
} from "renderer/pages/common/StandardGameCover";
import StandardGameDesc from "renderer/pages/common/StandardGameDesc";
import { Box, BoxInner } from "renderer/pages/PageStyles/boxes";
import { MeatProps } from "renderer/scenes/HubScene/Meats/types";
import styled from "renderer/styles";
import { T, _ } from "renderer/t";
import { recordingLogger } from "common/logger";
import { hookLogging, onNotification, onRequest } from "common/helpers/bridge";

enum Stage {
  Scanning,
  NeedConfirm,
  Done,
}

const coverHeight = 20;
const coverWidth = (coverHeight / standardCoverHeight) * standardCoverWidth;

/*
 * Log sizes itself with a height: 100% chain, which only works under an
 * ancestor with a definite height; here it must instead fill whatever
 * space is left above the button row, so the container, the table and
 * the scrolling tbody are all turned into min-height: 0 flex items.
 */
const StyledLog = styled(Log)`
  flex-grow: 1;
  min-height: 0;
  height: auto;
  display: flex;
  flex-direction: column;
  padding-bottom: 1em;

  table {
    flex-grow: 1;
    min-height: 0;
    height: auto;
    display: flex;
    flex-direction: column;
  }

  tbody {
    flex-grow: 1;
    min-height: 0;
    height: auto;
  }
`;

const TinyCover = styled(StandardGameCover)`
  width: ${coverWidth}px;
  height: ${coverHeight}px;
  overflow: hidden;

  margin-right: 8px;
`;

const PageScan = styled(Page)`
  user-select: none;
  height: 100%;
  padding: 20px;
`;

const WideBox = styled(Box)`
  width: 100%;
`;

const ListDiv = styled.div`
  flex-grow: 1000; /* Filler is 100 */
  flex-shrink: 0;
`;

const DoneDiv = styled.div`
  flex-grow: 1000; /* Filler is 100 */
  min-height: 0;
  display: flex;
  flex-direction: column;
`;

const ListDivSpacer = styled.div`
  flex-shrink: 0;
  height: 24px;
`;

const List = styled.ul`
  overflow-y: auto;
  max-height: 300px;
  min-width: 120px;
  margin-top: 1em;
  flex-grow: 1;

  li {
    display: flex;
    flex-direction: row;
    align-items: center;
    margin: 6px 0;
  }
`;

const SectionDiv = styled.div`
  padding: 8px;
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: center;
`;

const Scanning = ({
  game,
  progress,
}: {
  /** undefined until the scan yields its first game */
  game: Game | undefined;
  progress: number;
}) => (
  <>
    <SectionDiv>
      <WideBox>
        <BoxInner>
          <StandardGameCover game={game} />
          <FilterSpacer />
          <StandardGameDesc game={game} />
          <FilterSpacer />
        </BoxInner>
      </WideBox>
    </SectionDiv>
    <Filler />
    <SectionDiv>
      <LoadingCircle wide progress={progress} />
      <FilterSpacer />
      {T(_("preferences.scan_install_locations.looking_for_games"))}
    </SectionDiv>
  </>
);

const NeedConfirm = ({ games }: { games: Game[] }) => (
  <ListDiv>
    <p>{T(_("preferences.scan_install_locations.message"))}</p>
    <List>
      {games.map((g) => (
        <li key={g.id}>
          <TinyCover game={g} showGifMarker={false} />
          <span>{g.title}</span>
        </li>
      ))}
    </List>
    <Filler />
  </ListDiv>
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
    <DoneDiv>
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
      <ListDivSpacer />
      {showLog ? (
        <StyledLog log={log} />
      ) : (
        <Link
          label={T(_("grid.item.view_details"))}
          onClick={() => setShowLog(true)}
        />
      )}
    </DoneDiv>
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
    <PageScan>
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
    </PageScan>
  );
};

export default ScanInstallLocations;
