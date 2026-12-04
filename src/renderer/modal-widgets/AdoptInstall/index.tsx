import { asError, getErrorStack } from "common/butlerd/errors";
import { lighten, transparentize } from "polished";
import { actions } from "common/actions";
import * as messages from "common/butlerd/messages";
import {
  Game,
  InstallLocationSummary,
  Platform,
  Upload,
} from "common/butlerd/messages";
import { formatError } from "common/format/errors";
import { formatUploadTitle } from "common/format/upload";
import { hookLogging } from "common/helpers/bridge";
import { recordingLogger } from "common/logger";
import type { PathKind } from "common/ipc";
import { ModalWidgetProps } from "common/modals";
import { AdoptInstallParams, AdoptInstallResponse } from "common/modals/types";
import { ambientWind } from "common/util/navigation";
import React, { useEffect, useRef, useState } from "react";
import { useIntl } from "react-intl";
import Button from "renderer/basics/Button";
import Filler from "renderer/basics/Filler";
import Floater from "renderer/basics/Floater";
import Icon from "renderer/basics/Icon";
import Link from "renderer/basics/Link";
import { ModalButtons } from "renderer/basics/modal-styles";
import SimpleSelect from "renderer/basics/SimpleSelect";
import { electron, files } from "renderer/bridge";
import { rcall } from "renderer/butlerd/rcall";
import { doAsync } from "renderer/helpers/doAsync";
import { LoadingStateDiv } from "renderer/basics/LoadingState";
import { useAppDispatch, useAppSelector } from "renderer/hooks/redux";
import { useWatcher } from "renderer/hooks/useWatcher";
import { rendererLogger } from "renderer/logger";
import modals from "renderer/modals";
import UploadOptionComponent, {
  UploadOption,
} from "renderer/modal-widgets/PlanInstall/UploadOptionComponent";
import { ModalWidgetDiv } from "renderer/modal-widgets/styles";
import { FilterSpacer } from "renderer/pages/common/SortsAndFilters";
import styled from "renderer/styles";
import { T, TString, _ } from "renderer/t";

const logger = rendererLogger.child("AdoptInstall");

const AdoptInstallDiv = styled(ModalWidgetDiv)`
  min-width: 640px;
  max-width: 640px;
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

const IntroDiv = styled.div`
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 14px;
`;

const CoverImg = styled.img`
  width: 76px;
  height: 60px;
  object-fit: cover;
  flex-shrink: 0;
`;

const IntroText = styled.div`
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;

  .title {
    font-size: ${(props) => props.theme.fontSizes.larger};
    font-weight: bold;
  }

  .explainer {
    color: ${(props) => props.theme.secondaryText};
    line-height: 1.4;
  }
`;

const DropZone = styled.div`
  border: 2px dashed ${(props) => props.theme.inputBorder};
  border-radius: 4px;
  background: ${(props) => props.theme.itemBackground};
  padding: 28px 24px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  transition: border-color 0.15s, background 0.15s;

  &.dragover {
    border-color: ${(props) => props.theme.accent};
    background: rgba(255, 255, 255, 0.04);
  }

  .drop-icon {
    font-size: 32px;
    color: ${(props) => props.theme.secondaryText};
  }

  .drop-hint {
    color: ${(props) => props.theme.secondaryText};
  }
`;

const RequirementDiv = styled.div`
  color: ${(props) => props.theme.secondaryText};
  font-size: ${(props) => props.theme.fontSizes.smaller};
  line-height: 1.5;

  code {
    font-family: monospace;
    color: ${(props) => props.theme.inputText};
  }
`;

const RequirementLink = styled(Link)`
  margin-left: 8px;
  font-size: ${(props) => props.theme.fontSizes.smaller};
`;

const FolderRow = styled.div`
  border: 1px solid ${(props) => props.theme.inputBorder};
  border-radius: 2px;
  background: ${(props) => props.theme.inputBackground};
  padding: 10px 12px;
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 10px;

  &.invalid {
    border-color: ${(props) => transparentize(0.4, props.theme.error)};
  }

  .path {
    font-family: monospace;
    font-size: ${(props) => props.theme.fontSizes.small};
    color: ${(props) => props.theme.inputText};
    word-break: break-all;
  }

  .ok {
    color: ${(props) => props.theme.success};
  }

  .invalid-icon {
    color: ${(props) => props.theme.error};
  }
`;

const UploadQuestionDiv = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const ProblemBox = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px 14px;
  border-radius: 4px;
  background: ${(props) => transparentize(0.9, props.theme.error)};
  border: 1px solid ${(props) => transparentize(0.65, props.theme.error)};
  line-height: 1.45;

  .problem {
    color: ${(props) => lighten(0.1, props.theme.error)};
  }

  .fix {
    color: ${(props) => props.theme.secondaryText};

    code {
      font-family: monospace;
      font-size: ${(props) => props.theme.fontSizes.small};
      color: ${(props) => props.theme.inputText};
    }
  }
`;

const CautionCallout = styled.div`
  display: flex;
  flex-direction: row;
  align-items: flex-start;
  gap: 12px;
  padding: 12px 14px;
  border-radius: 4px;
  background: ${(props) => transparentize(0.88, props.theme.caution)};
  border: 1px solid ${(props) => transparentize(0.65, props.theme.caution)};
  color: ${(props) => props.theme.baseText};
  line-height: 1.45;

  .icon {
    color: ${(props) => lighten(0.08, props.theme.caution)};
    margin-top: 2px;
    font-size: 110%;
  }
`;

const HintParagraph = styled.div`
  line-height: 1.4;
  color: ${(props) => props.theme.secondaryText};
  font-size: ${(props) => props.theme.fontSizes.baseText};
`;

const ErrorContainer = styled.div`
  display: flex;
  flex-direction: row;
  align-items: center;
`;

const ErrorButtons = styled.div`
  flex-shrink: 0;
`;

const ErrorParagraph = styled.div`
  flex-grow: 1;
  line-height: 1.4;
  margin-right: 1em;
  color: ${(props) => props.theme.error};
  font-size: ${(props) => props.theme.fontSizes.baseText};
`;

/** the folder butler stores pending downloads in, refused by Install.Adopt */
const ReservedFolderNames = ["downloads", ".prefixes"];

interface FolderMatch {
  location: InstallLocationSummary;
  /** folder name directly beneath the location */
  name: string;
}

/** strip trailing separators and unify to forward slashes for comparison */
function normalizeFolderPath(p: string, foldDriveLetter: boolean): string {
  let out = p.replace(/\\/g, "/");
  while (out.length > 1 && out.endsWith("/")) {
    out = out.slice(0, -1);
  }
  if (foldDriveLetter && /^[A-Za-z]:/.test(out)) {
    out = out.slice(0, 1).toLowerCase() + out.slice(1);
  }
  return out;
}

function splitFolderPath(p: string): { parent: string; name: string } | null {
  const norm = normalizeFolderPath(p, false);
  const idx = norm.lastIndexOf("/");
  if (idx <= 0 || idx === norm.length - 1) {
    // filesystem root or a relative path: never adoptable
    return null;
  }
  return { parent: norm.slice(0, idx), name: norm.slice(idx + 1) };
}

/**
 * The install location the picked folder sits directly beneath, if any.
 * Recomputed against current locations so an outdated pick degrades to
 * the "outside a location" message instead of a butlerd error.
 */
function matchFolder(
  path: string | undefined,
  installLocations: InstallLocationSummary[],
  foldDriveLetter: boolean
): FolderMatch | null {
  if (!path) {
    return null;
  }
  const split = splitFolderPath(path);
  if (!split) {
    return null;
  }
  // beyond the drive letter, an exact match guarantees butler joins
  // to exactly the picked folder; a spurious case mismatch only shows
  // the outside-location message, never adopts the wrong folder
  const parent = normalizeFolderPath(split.parent, foldDriveLetter);
  for (const location of installLocations) {
    if (normalizeFolderPath(location.path, foldDriveLetter) === parent) {
      return { location, name: split.name };
    }
  }
  return null;
}

function isReservedFolder(path: string | undefined): boolean {
  if (!path) {
    return false;
  }
  const split = splitFolderPath(path);
  return !!split && ReservedFolderNames.includes(split.name.toLowerCase());
}

function uploadToOption(u: Upload, incompatible?: boolean): UploadOption {
  return {
    label: formatUploadTitle(u),
    value: u.id,
    upload: u,
    incompatible,
  };
}

interface PickFolderProps {
  location: InstallLocationSummary | undefined;
  onChooseFolder: () => void;
  onPickFolder: (path: string) => void;
  onBrowseLocation: () => void;
}

const PickFolder = ({
  location,
  onChooseFolder,
  onPickFolder,
  onBrowseLocation,
}: PickFolderProps) => {
  const [dragHover, setDragHover] = useState(false);

  const onDragOver = (ev: React.DragEvent) => {
    ev.preventDefault();
    setDragHover(true);
  };

  const onDrop = (ev: React.DragEvent) => {
    ev.preventDefault();
    setDragHover(false);
    const file = ev.dataTransfer.files?.[0];
    if (!file) {
      return;
    }
    const path = electron.getPathForFile(file);
    if (path) {
      onPickFolder(path);
    }
  };

  return (
    <>
      <DropZone
        className={dragHover ? "dragover" : ""}
        onDragOver={onDragOver}
        onDragLeave={() => setDragHover(false)}
        onDrop={onDrop}
      >
        <Icon icon="folder-open" className="drop-icon" />
        <div className="drop-hint">{T(_("adopt_install.drop_hint"))}</div>
        <Button primary icon="folder-open" onClick={onChooseFolder}>
          {T(_("adopt_install.choose_folder"))}
        </Button>
      </DropZone>
      <RequirementDiv>
        {T(_("adopt_install.folder_requirement"))}
        <div>
          {location ? <code>{location.path}</code> : null}
          <RequirementLink
            label={T(_("adopt_install.open_location"))}
            onClick={onBrowseLocation}
          />
        </div>
      </RequirementDiv>
    </>
  );
};

interface ConfirmProps {
  game: Game;
  uploads: Upload[] | undefined;
  incompatibleUploads: Upload[] | undefined;
  pickedUploadId: number | undefined;
  onPickUpload: (uploadId: number) => void;
}

const Confirm = ({
  game,
  uploads,
  incompatibleUploads,
  pickedUploadId,
  onPickUpload,
}: ConfirmProps) => {
  const uploadOptions: UploadOption[] = [
    ...(uploads ?? []).map((u) => uploadToOption(u)),
    ...(incompatibleUploads ?? []).map((u) => uploadToOption(u, true)),
  ];

  const onUploadChange = (item: UploadOption) => {
    if (typeof item.value === "number") {
      onPickUpload(item.value);
    }
  };

  return (
    <>
      <UploadQuestionDiv>
        <div>{T(_("adopt_install.which_download"))}</div>
        <SimpleSelect
          onChange={onUploadChange}
          value={uploadOptions.find((o) => o.value === pickedUploadId)}
          options={uploadOptions}
          OptionComponent={UploadOptionComponent}
        />
      </UploadQuestionDiv>
      <CautionCallout>
        <Icon icon="warning" />
        <span>{T(_("adopt_install.caution", { title: game.title }))}</span>
      </CautionCallout>
    </>
  );
};

const kindProblems: { [K in Exclude<PathKind, "directory">]: string } = {
  file: "adopt_install.not_a_folder",
  missing: "adopt_install.folder_missing",
  symlink: "adopt_install.folder_symlink",
  unreadable: "adopt_install.folder_unreadable",
};

interface ProblemProps {
  /** undefined while the probe is running */
  kind: PathKind | undefined;
  reserved: boolean;
  hasReceipt: boolean | undefined;
  location: InstallLocationSummary | undefined;
  onScanLocations: () => void;
  onBrowseLocation: () => void;
}

const Problem = ({
  kind,
  reserved,
  hasReceipt,
  location,
  onScanLocations,
  onBrowseLocation,
}: ProblemProps) => {
  if (kind && kind !== "directory") {
    return (
      <ProblemBox>
        <div className="problem">{T(_(kindProblems[kind]))}</div>
      </ProblemBox>
    );
  }
  if (reserved) {
    return (
      <ProblemBox>
        <div className="problem">{T(_("adopt_install.reserved_folder"))}</div>
      </ProblemBox>
    );
  }
  if (hasReceipt) {
    return (
      <ProblemBox>
        <div className="problem">
          {T(_("adopt_install.folder_has_receipt"))}
        </div>
        <div className="fix">
          {T(_("adopt_install.folder_has_receipt_hint"))}
        </div>
        <div>
          <Button
            icon="search"
            label={T(["preferences.scan_install_locations"])}
            onClick={onScanLocations}
          />
        </div>
      </ProblemBox>
    );
  }
  return (
    <ProblemBox>
      <div className="problem">
        {T(_("adopt_install.folder_outside_location"))}
      </div>
      {location ? (
        <div className="fix">
          {T(_("adopt_install.move_folder_hint", { location: location.path }))}
        </div>
      ) : null}
      <div>
        <Button
          icon="folder-open"
          label={T(_("adopt_install.browse_location"))}
          onClick={onBrowseLocation}
        />
      </div>
    </ProblemBox>
  );
};

const AdoptError = ({
  error,
  onShowError,
}: {
  error: Error;
  onShowError: () => void;
}) => (
  <ErrorContainer>
    <ErrorParagraph>
      <Icon icon="error" /> {T(formatError(error))}
    </ErrorParagraph>
    <ErrorButtons>
      <Button label={T(["grid.item.view_details"])} onClick={onShowError} />
    </ErrorButtons>
  </ErrorContainer>
);

type Props = ModalWidgetProps<AdoptInstallParams, AdoptInstallResponse>;

const AdoptInstall = ({ modal }: Props) => {
  const dispatch = useAppDispatch();
  const intl = useIntl();
  const defaultInstallLocation = useAppSelector(
    (rs) => rs.preferences.defaultInstallLocation
  );
  const profileId = useAppSelector((rs) => rs.profile.profile?.id);
  const systemPlatform = useAppSelector((rs) => rs.system.platform);

  const [busy, setBusy] = useState(true);
  const [adopting, setAdopting] = useState(false);
  // seeded from widgetParams, refreshed by InstallGetUploads
  const [game, setGame] = useState(modal.widgetParams.game);
  // uploads compatible with the current platform
  const [uploads, setUploads] = useState<Upload[]>();
  // platform compatibility is advisory here - the user supplies the files
  const [incompatibleUploads, setIncompatibleUploads] = useState<Upload[]>();
  const [installLocations, setInstallLocations] = useState<
    InstallLocationSummary[]
  >([]);
  const [uploadsError, setUploadsError] = useState<Error>();
  // from the latest load of the install locations
  const [locationsError, setLocationsError] = useState<Error>();
  // from checking or linking the picked folder, with butler's log if any
  const [error, setError] = useState<Error>();
  const [log, setLog] = useState<string>();
  const [pickedUploadId, setPickedUploadId] = useState<number>();
  const [pickedFolderPath, setPickedFolderPath] = useState<string>();
  // both undefined while the probe for pickedFolderPath is in flight
  const [folderKind, setFolderKind] = useState<PathKind>();
  const [hasReceipt, setHasReceipt] = useState<boolean>();
  // counts picks, so a probe can tell whether it's still the latest one
  const latestPick = useRef(0);

  const loadInstallLocations = () => {
    doAsync(async () => {
      try {
        const res = await rcall(messages.InstallLocationsList, {});
        setInstallLocations(res.installLocations);
        setLocationsError(undefined);
      } catch (e) {
        setLocationsError(asError(e));
      }
    });
  };

  useWatcher((watcher) => {
    watcher.on(actions.installLocationsChanged, async () => {
      loadInstallLocations();
    });
  });

  useEffect(() => {
    loadInstallLocations();

    doAsync(async () => {
      try {
        const res = await rcall(messages.InstallGetUploads, {
          gameId: game.id,
          profileId,
        });
        const incompatible = res.incompatibleUploads ?? [];
        const requestedId = modal.widgetParams.uploadId;
        const all = [...res.uploads, ...incompatible];
        setGame(res.game);
        setUploads(res.uploads);
        setIncompatibleUploads(incompatible);
        setPickedUploadId(
          (requestedId && all.find((u) => u.id === requestedId)?.id) ||
            (all.length > 0 ? all[0].id : undefined)
        );
      } catch (e) {
        setUploadsError(asError(e));
      }
      setBusy(false);
    });
  }, []);

  const defaultLocation =
    installLocations.find((il) => il.id === defaultInstallLocation) ??
    installLocations[0];
  const match = matchFolder(
    pickedFolderPath,
    installLocations,
    systemPlatform === Platform.Windows
  );
  const reserved = isReservedFolder(pickedFolderPath);
  const canAdopt =
    !busy &&
    !adopting &&
    !!pickedUploadId &&
    // undefined means the probe is still running
    folderKind === "directory" &&
    hasReceipt === false &&
    // the folder was matched against a list that may be out of date
    !locationsError &&
    !!match &&
    !reserved;

  const close = () => {
    dispatch(actions.closeModal({ wind: modal.wind, id: modal.id }));
  };

  const pickFolder = (path: string) => {
    const pick = ++latestPick.current;
    setPickedFolderPath(path);
    setError(undefined);
    setLog(undefined);
    setFolderKind(undefined);
    setHasReceipt(undefined);
    doAsync(async () => {
      const kind = await files.pathKind(path);
      const receipt =
        kind === "directory"
          ? await files.pathKind(`${path}/.itch/receipt.json.gz`)
          : "missing";
      if (latestPick.current !== pick) {
        return;
      }
      // when the receipt can't be checked, neither can the folder
      setFolderKind(receipt === "unreadable" ? "unreadable" : kind);
      setHasReceipt(receipt !== "missing");
    });
  };

  const pickUpload = (uploadId: number) => {
    setPickedUploadId(uploadId);
    // whatever went wrong was about the previous download
    setError(undefined);
    setLog(undefined);
  };

  const onChooseFolder = () => {
    doAsync(async () => {
      const filePaths = await electron.showOpenDialog({
        title: TString(intl, _("adopt_install.choose_folder_title")),
        properties: ["openDirectory"],
        defaultPath: defaultLocation?.path,
      });
      if (!filePaths || filePaths.length === 0) {
        return;
      }
      pickFolder(filePaths[0]);
    });
  };

  const onScanLocations = () => {
    dispatch(
      actions.closeModal({
        wind: modal.wind,
        id: modal.id,
        action: actions.scanInstallLocations({}),
      })
    );
  };

  const onBrowseLocation = () => {
    if (defaultLocation) {
      dispatch(actions.browseInstallLocation({ id: defaultLocation.id }));
    }
  };

  const showError = (error: Error, log?: string) => {
    dispatch(
      actions.openModal(
        modals.showError.make({
          wind: ambientWind(),
          title: ["prompt.install_error.title"],
          message: TString(intl, formatError(error)),
          widgetParams: {
            game,
            rawError: error,
            log: log || "",
          },
          buttons: ["ok"],
        })
      )
    );
  };

  const onAdopt = () => {
    if (!match || !pickedUploadId) {
      return;
    }

    setAdopting(true);
    setError(undefined);
    setLog(undefined);
    doAsync(async () => {
      const { wind, id } = modal;
      // block the header X and Escape while butler takes ownership of
      // the folder; closing mid-RPC would not stop it
      dispatch(actions.setModalUnclosable({ wind, id, unclosable: true }));
      const recLogger = recordingLogger(logger);
      try {
        await rcall(
          messages.InstallAdopt,
          {
            gameId: game.id,
            uploadId: pickedUploadId,
            installLocationId: match.location.id,
            installFolderName: match.name,
            profileId,
          },
          [hookLogging(recLogger)]
        );
        close();
        dispatch(actions.newItemsImported({}));
        dispatch(
          actions.statusMessage({
            message: ["adopt_install.success", { title: game.title }],
          })
        );
      } catch (e) {
        logger.error(`While adopting folder: ${getErrorStack(e)}`);
        dispatch(actions.setModalUnclosable({ wind, id, unclosable: false }));
        setAdopting(false);
        setError(asError(e));
        setLog(recLogger.getLog());
      }
    });
  };

  // without uploads or locations there is no form to show
  const deadEnd = uploadsError ?? locationsError;
  // what to show above the form: the folder's own error, or a failed
  // reload of the locations it's being checked against
  const formError = error ?? locationsError;

  let main: JSX.Element;
  if (busy || adopting) {
    main = (
      <LoadingStateDiv>
        {adopting
          ? T(_("adopt_install.linking_folder"))
          : T(["sidebar.loading"])}
        <FilterSpacer />
        <Floater />
      </LoadingStateDiv>
    );
  } else if (deadEnd && (!uploads || installLocations.length === 0)) {
    // the form below is a dead end without uploads and locations
    main = (
      <AdoptError error={deadEnd} onShowError={() => showError(deadEnd)} />
    );
  } else if (
    uploads &&
    uploads.length + (incompatibleUploads?.length ?? 0) === 0
  ) {
    main = <HintParagraph>{T(_("adopt_install.no_uploads"))}</HintParagraph>;
  } else if (!pickedFolderPath) {
    main = (
      <PickFolder
        location={defaultLocation}
        onChooseFolder={onChooseFolder}
        onPickFolder={pickFolder}
        onBrowseLocation={onBrowseLocation}
      />
    );
  } else {
    const valid =
      !!match &&
      !reserved &&
      (!folderKind || folderKind === "directory") &&
      !hasReceipt;
    main = (
      <>
        <FolderRow className={valid ? "" : "invalid"}>
          {valid ? (
            <Icon icon="folder-open" />
          ) : (
            <Icon icon="warning" className="invalid-icon" />
          )}
          <span className="path">{pickedFolderPath}</span>
          {valid ? <Icon icon="checkmark" className="ok" /> : null}
          <Filler />
          <Link
            label={T(_("adopt_install.change_folder"))}
            onClick={onChooseFolder}
          />
        </FolderRow>
        {!valid ? (
          <Problem
            kind={folderKind}
            reserved={reserved}
            hasReceipt={hasReceipt}
            location={defaultLocation}
            onScanLocations={onScanLocations}
            onBrowseLocation={onBrowseLocation}
          />
        ) : (
          <>
            {formError ? (
              <AdoptError
                error={formError}
                onShowError={() => showError(formError, error && log)}
              />
            ) : null}
            <Confirm
              game={game}
              uploads={uploads}
              incompatibleUploads={incompatibleUploads}
              pickedUploadId={pickedUploadId}
              onPickUpload={pickUpload}
            />
          </>
        )}
      </>
    );
  }

  const coverUrl = game.stillCoverUrl || game.coverUrl;

  return (
    <AdoptInstallDiv>
      <IntroDiv>
        {coverUrl ? <CoverImg src={coverUrl} /> : null}
        <IntroText>
          <div className="title">{T(_("adopt_install.title"))}</div>
          <div className="explainer">{T(_("adopt_install.intro"))}</div>
        </IntroText>
      </IntroDiv>
      {main}
      <ModalButtons>
        <Button onClick={close} disabled={adopting}>
          {T(["prompt.action.cancel"])}
        </Button>
        <Filler />
        <Button disabled={!canAdopt} icon="link" primary onClick={onAdopt}>
          {T(_("adopt_install.link_button"))}
        </Button>
      </ModalButtons>
    </AdoptInstallDiv>
  );
};

export default AdoptInstall;
