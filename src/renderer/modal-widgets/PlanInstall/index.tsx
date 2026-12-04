import { asError, asRequestError, getErrorStack } from "common/butlerd/errors";
import classNames from "classnames";
import { lighten, transparentize } from "polished";
import uuid from "common/util/uuid";
import { actions } from "common/actions";
import * as messages from "common/butlerd/messages";
import {
  Code,
  DownloadReason,
  InstallLocationSummary,
  InstallPlanInfo,
  Platform,
  Upload,
  InstallGetUploads,
  InstallPlanUpload,
} from "common/butlerd/messages";
import { formatError, getInstallPlanInfoError } from "common/format/errors";
import { fileSize } from "common/format/filesize";
import { formatPlatform } from "common/format/platform";
import { formatUploadTitle, uploadPlatformList } from "common/format/upload";
import { ModalWidgetProps } from "common/modals";
import modals from "renderer/modals";
import { PlanInstallParams, PlanInstallResponse } from "common/modals/types";
import { RootState } from "common/types";
import { ambientWind } from "common/util/navigation";
import React, { useEffect, useRef, useState } from "react";
import { useIntl } from "react-intl";
import { useStore } from "react-redux";
import Button from "renderer/basics/Button";
import Filler from "renderer/basics/Filler";
import Floater from "renderer/basics/Floater";
import Icon from "renderer/basics/Icon";
import { ModalButtons } from "renderer/basics/modal-styles";
import SimpleSelect from "renderer/basics/SimpleSelect";
import { rcall } from "renderer/butlerd/rcall";
import { doAsync } from "renderer/helpers/doAsync";
import { LoadingStateDiv } from "renderer/basics/LoadingState";
import { useAppDispatch, useAppSelector } from "renderer/hooks/redux";
import { useWatcher } from "renderer/hooks/useWatcher";
import { rendererLogger } from "renderer/logger";
import InstallLocationOptionComponent, {
  InstallLocationOption,
  InstallLocationOptionAdd,
} from "renderer/modal-widgets/PlanInstall/InstallLocationOptionComponent";
import UploadOptionComponent, {
  UploadOption,
} from "renderer/modal-widgets/PlanInstall/UploadOptionComponent";
import { ModalWidgetDiv } from "renderer/modal-widgets/styles";
import { FilterSpacer } from "renderer/pages/common/SortsAndFilters";
import StandardGameCover from "renderer/pages/common/StandardGameCover";
import StandardGameDesc from "renderer/pages/common/StandardGameDesc";
import { Box, BoxInner } from "renderer/pages/PageStyles/boxes";
import styled, * as styles from "renderer/styles";
import { T, TString, _ } from "renderer/t";
import { recordingLogger } from "common/logger";
import { hookLogging } from "common/helpers/bridge";

const DiskSpaceIcon = styled(Icon)`
  margin-left: 8px;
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

const WideBox = styled(Box)`
  width: 100%;
  position: relative;
`;

const MoreActionsButton = styled.button`
  ${styles.resetButton};

  position: absolute;
  top: 8px;
  right: 10px;

  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 0.4em;

  font-size: ${(props) => props.theme.fontSizes.baseText};
  color: ${(props) => props.theme.secondaryText};
  transition: color 0.2s;

  &:hover {
    color: ${(props) => props.theme.secondaryTextHover};
  }

  /* the icon font only has a vertical "more" glyph, so rotate it */
  .icon {
    transform: rotate(90deg);
  }
`;

const SizeTable = styled.table`
  td {
    line-height: 2.5;
    padding-right: 0.4em;

    &.low {
      color: ${(props) => props.theme.error};
    }

    &.desc {
      color: ${(props) => props.theme.secondaryText};
    }

    strong {
      font-weight: bold;
    }

    i {
      font-size: 80%;
      opacity: 0.6;
    }
  }
`;

const PlanInstallDiv = styled(ModalWidgetDiv)`
  min-width: 800px;
  max-width: 800px;
  min-height: 500px;
  max-height: 500px;
  display: flex;
  flex-direction: column;
`;

const SelectGroup = styled.div`
  width: 100%;
  display: flex;
  flex-direction: row;
  justify-content: flex-start;
  align-items: center;

  padding: 0.4em 0;
`;

const SelectHeader = styled.h3`
  width: 150px;
`;

const StyledSelect = styled.select`
  flex-grow: 1;
  padding: 0.4em;
  border: 1px solid ${(props) => props.theme.filterBorder};
  border-radius: 3px;
  color: ${(props) => props.theme.baseText};

  background: rgba(0, 0, 0, 0.1);
  font-size: ${(props) => props.theme.fontSizes.large};
`;

const AdoptHintParagraph = styled.div`
  margin-top: 0.6em;
  line-height: 1.4;
  color: ${(props) => props.theme.secondaryText};
  font-size: ${(props) => props.theme.fontSizes.baseText};
`;

const NoCompatibleParagraph = styled.div`
  flex-grow: 1;
  line-height: 1.4;
  margin-right: 1em;
  color: ${(props) => props.theme.secondaryText};
  font-size: ${(props) => props.theme.fontSizes.baseText};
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
    /* Nudge the icon to sit on the cap line of the first text line. */
    margin-top: 2px;
    font-size: 110%;
  }
`;

/** pseudo-option value for the "Other downloads" group header */
const OtherDownloadsHeader = "header:other-downloads";
/** pseudo-option value for the "show all downloads" reveal affordance */
const ShowIncompatibleAction = "action:show-incompatible";

function uploadToOption(u: Upload, incompatible?: boolean): UploadOption {
  return {
    label: `${formatUploadTitle(u)} ${u.size > 0 ? fileSize(u.size) : ""}`,
    value: u.id,
    upload: u,
    incompatible,
  };
}

// an upload can be filtered out for reasons other than platform (wrong
// architecture, or an installer format we don't handle), so only claim
// "it's for another platform" when its tags actually say so
function incompatibleWarning(upload: Upload, systemPlatform: Platform) {
  const platform = formatPlatform(systemPlatform);
  const title = formatUploadTitle(upload);
  const uploadPlatforms = uploadPlatformList(upload);

  if (uploadPlatforms.length === 0) {
    return _("plan_install.untagged_warning", { title, platform });
  }
  if (uploadPlatforms.includes(systemPlatform)) {
    // tagged for this platform but still filtered (arch/format)
    return _("plan_install.system_incompatible_warning", { title });
  }
  return _("plan_install.incompatible_warning", {
    title,
    platform,
    uploadPlatforms: uploadPlatforms.map(formatPlatform).join(", "),
  });
}

const ComputingSpace = () => (
  <LoadingStateDiv>
    {T(_("plan_install.computing_space_requirements"))}
    <FilterSpacer />
    <Floater />
  </LoadingStateDiv>
);

const PlanError = ({
  error,
  onShowError,
}: {
  error: Error;
  onShowError: () => void;
}) => {
  const unsupportedHost =
    asRequestError(error)?.rpcError.code === Code.UnsupportedHost;
  return (
    <>
      <ErrorContainer>
        <ErrorParagraph>
          <Icon icon="error" /> {T(formatError(error))}
        </ErrorParagraph>
        <ErrorButtons>
          <Button label={T(["grid.item.view_details"])} onClick={onShowError} />
        </ErrorButtons>
      </ErrorContainer>
      {unsupportedHost ? (
        <AdoptHintParagraph>
          {T(_("plan_install.adopt_hint"))}
        </AdoptHintParagraph>
      ) : null}
    </>
  );
};

const Sizes = ({
  info,
  installLocation,
}: {
  info: InstallPlanInfo;
  installLocation: InstallLocationSummary;
}) => {
  // diskUsage is only absent when planning failed, in which case we render
  // the error branch instead of this one
  const requiredSpace = info.diskUsage ? info.diskUsage.neededFreeSpace : -1;
  const freeSpace = installLocation.sizeInfo
    ? installLocation.sizeInfo.freeSize
    : -1;
  const haveEnoughSpace = requiredSpace <= freeSpace;

  return (
    <SizeTable>
      <tbody>
        <tr>
          <td className="desc">{T(_("plan_install.disk_space_required"))}</td>
          <td>
            <strong>{requiredSpace > 0 ? fileSize(requiredSpace) : "?"}</strong>
          </td>
        </tr>
        <tr>
          <td className="desc">{T(_("plan_install.disk_space_available"))}</td>
          <td className={classNames({ low: !haveEnoughSpace })}>
            <strong>{freeSpace >= 0 ? fileSize(freeSpace) : "?"}</strong>
            {haveEnoughSpace ? (
              <DiskSpaceIcon icon="checkmark" />
            ) : (
              <DiskSpaceIcon icon="warning" />
            )}
          </td>
        </tr>
      </tbody>
    </SizeTable>
  );
};

interface PlanDetailsProps {
  uploads: Upload[] | undefined;
  incompatibleUploads: Upload[] | undefined;
  pickedUpload: Upload | undefined;
  pickedIsIncompatible: boolean;
  infoBusy: boolean;
  info: InstallPlanInfo | undefined;
  installLocation: InstallLocationSummary | undefined;
}

const PlanDetails = ({
  uploads,
  incompatibleUploads,
  pickedUpload,
  pickedIsIncompatible,
  infoBusy,
  info,
  installLocation,
}: PlanDetailsProps) => {
  const systemPlatform = useAppSelector((rs) => rs.system.platform);

  const noCompatible = uploads && uploads.length == 0;
  const hasIncompatible = (incompatibleUploads?.length ?? 0) > 0;
  if (noCompatible && !hasIncompatible) {
    return (
      <ErrorContainer>
        <ErrorParagraph>
          <Icon icon="error" /> {T(_("plan_install.no_available_downloads"))}
        </ErrorParagraph>
      </ErrorContainer>
    );
  }
  if (noCompatible && !pickedUpload) {
    // the "show all downloads" affordance lives in the upload dropdown itself
    return (
      <NoCompatibleParagraph>
        {T(
          _("plan_install.no_compatible_downloads", {
            platform: formatPlatform(systemPlatform),
          })
        )}
      </NoCompatibleParagraph>
    );
  }
  return (
    <>
      {pickedIsIncompatible && pickedUpload ? (
        <CautionCallout>
          <Icon icon="warning" />
          <span>{T(incompatibleWarning(pickedUpload, systemPlatform))}</span>
        </CautionCallout>
      ) : null}
      {infoBusy ? (
        <ComputingSpace />
      ) : info && installLocation ? (
        <Sizes info={info} installLocation={installLocation} />
      ) : null}
    </>
  );
};

type Props = ModalWidgetProps<PlanInstallParams, PlanInstallResponse>;

const PlanInstall = ({ modal }: Props) => {
  const dispatch = useAppDispatch();
  const intl = useIntl();
  const store = useStore<RootState>();
  const profileId = useAppSelector((rs) => rs.profile.profile?.id);

  const [busy, setBusy] = useState(true);
  const [infoBusy, setInfoBusy] = useState(false);
  // seeded from widgetParams, refreshed by InstallGetUploads
  const [game, setGame] = useState(modal.widgetParams.game);
  // uploads compatible with the current platform
  const [uploads, setUploads] = useState<Upload[]>();
  // uploads butler filtered out for this platform (untagged or other-platform)
  const [incompatibleUploads, setIncompatibleUploads] = useState<Upload[]>();
  // true once the user has revealed the incompatible group
  const [showingIncompatible, setShowingIncompatible] = useState(false);
  const [info, setInfo] = useState<InstallPlanInfo>();
  const [error, setError] = useState<Error>();
  const [log, setLog] = useState<string>();
  // kept apart from error, which every size check resets
  const [locationsError, setLocationsError] = useState<Error>();
  const [installLocations, setInstallLocations] = useState<
    InstallLocationSummary[]
  >([]);
  const [pickedUploadId, setPickedUploadId] = useState<number>();
  const [pickedInstallLocationId, setPickedInstallLocationId] =
    useState<string>();
  // id of the Install.PlanUpload request in flight, if any
  const planRequestId = useRef<string>();

  const cancelPlanRequest = () => {
    if (planRequestId.current) {
      rcall(messages.InstallCancel, { id: planRequestId.current }).catch(() => {
        // Ignore errors - request may have already completed
      });
    }
  };

  const loadPlanInfo = (uploadId: number) => {
    cancelPlanRequest();

    const requestId = uuid();
    planRequestId.current = requestId;
    setInfoBusy(true);
    setInfo(undefined);
    setError(undefined);
    setLog(undefined);

    doAsync(async () => {
      // a newer request owns the result once the upload changes
      const superseded = () => planRequestId.current !== requestId;
      const logger = recordingLogger(rendererLogger);
      try {
        const res = await rcall(
          InstallPlanUpload,
          { uploadId, id: requestId },
          [hookLogging(logger)]
        );
        if (superseded()) {
          return;
        }
        setInfo(res.info);
        setError(
          res.info && res.info.error
            ? getInstallPlanInfoError(res.info) ?? undefined
            : undefined
        );
        setLog(logger.getLog());
      } catch (e) {
        if (superseded()) {
          return;
        }
        setError(asError(e));
        setLog(logger.getLog());
      }
      planRequestId.current = undefined;
      setInfoBusy(false);
    });
  };

  // the watcher calls this long after mount, so the default location is
  // read from the store instead of a render
  const loadInstallLocations = () => {
    doAsync(async () => {
      const { defaultInstallLocation } = store.getState().preferences;
      try {
        const res = await rcall(messages.InstallLocationsList, {});
        const defaultRecord =
          res.installLocations.find((il) => il.id === defaultInstallLocation) ??
          res.installLocations[0];
        setInstallLocations(res.installLocations);
        setPickedInstallLocationId(defaultRecord?.id);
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

    const { uploadId } = modal.widgetParams;
    let unmounted = false;
    doAsync(async () => {
      try {
        // profileId scopes bundle ownership materialization to the active
        // profile (this endpoint has install intent)
        const res = await rcall(InstallGetUploads, {
          gameId: game.id,
          profileId,
        });
        if (unmounted) {
          return;
        }
        // defensive: older butlers don't return this field
        const incompatible = res.incompatibleUploads ?? [];
        // when a game has *only* incompatible uploads there's nothing to
        // gate behind a reveal - show them directly (the notice and the
        // per-upload warnings already make the situation obvious)
        const onlyIncompatible =
          res.uploads.length === 0 && incompatible.length > 0;
        // never auto-pick an incompatible upload: installing one should
        // always be a deliberate choice
        const picked =
          uploadId || (res.uploads.length > 0 ? res.uploads[0].id : undefined);
        // if the caller pre-picked an upload that butler classified as
        // incompatible, reveal the group so the pick is actually visible
        const pickedIncompatible =
          !!uploadId &&
          !res.uploads.find((u) => u.id === uploadId) &&
          !!incompatible.find((u) => u.id === uploadId);
        setGame(res.game);
        setUploads(res.uploads);
        setIncompatibleUploads(incompatible);
        setShowingIncompatible(
          (showing) => showing || onlyIncompatible || pickedIncompatible
        );
        setPickedUploadId(picked);
        setBusy(false);
        if (picked) {
          loadPlanInfo(picked);
        }
      } catch (e) {
        if (unmounted) {
          return;
        }
        setBusy(false);
        setError(asError(e));
      }
    });

    return () => {
      unmounted = true;
      cancelPlanRequest();
    };
  }, []);

  /** compatible + incompatible uploads, in display order */
  const allUploads = [...(uploads ?? []), ...(incompatibleUploads ?? [])];
  // install requires the picked upload to actually resolve - a stale or
  // invalid pickedUploadId must not enable the button
  const pickedUpload = allUploads.find((u) => u.id === pickedUploadId);
  const pickedIsIncompatible =
    !!pickedUpload && !(uploads ?? []).find((u) => u.id === pickedUploadId);
  const pickedInstallLocation = installLocations.find(
    (il) => il.id === pickedInstallLocationId
  );
  // a failed reload doesn't matter while an earlier list is still loaded
  const shownError =
    error ?? (installLocations.length === 0 ? locationsError : undefined);
  const canInstall =
    !shownError && !busy && !!pickedUpload && !!pickedInstallLocation;

  const locationOptions: InstallLocationOption[] = installLocations.map(
    (il) => ({
      label: il.sizeInfo
        ? `${il.path} (${fileSize(il.sizeInfo.freeSize)} free)`
        : il.path,
      value: il.id,
      location: il,
    })
  );
  locationOptions.push({
    label: _("preferences.install_location.add"),
    value: InstallLocationOptionAdd,
    location: null,
  });

  const incompatible = incompatibleUploads ?? [];
  const uploadOptions: UploadOption[] = (uploads ?? []).map((u) =>
    uploadToOption(u)
  );
  if (showingIncompatible && incompatible.length > 0) {
    // only label the group when there are compatible uploads above it
    if (uploadOptions.length > 0) {
      uploadOptions.push({
        value: OtherDownloadsHeader,
        label: _("plan_install.other_downloads"),
        isHeader: true,
      });
    }
    for (const u of incompatible) {
      uploadOptions.push(uploadToOption(u, true));
    }
  } else if (incompatible.length > 0) {
    // a game with only incompatible uploads auto-reveals them, so this
    // affordance only appears when compatible uploads exist above it
    uploadOptions.push({
      value: ShowIncompatibleAction,
      label: _("plan_install.show_all_downloads"),
      isAction: true,
      onSelect: () => setShowingIncompatible(true),
    });
  }

  const close = () => {
    dispatch(actions.closeModal({ wind: modal.wind, id: modal.id }));
  };

  const showError = (error: unknown, log: string) => {
    dispatch(
      actions.openModal(
        modals.showError.make({
          wind: ambientWind(),
          title: ["prompt.install_error.title"],
          message: TString(intl, formatError(error)),
          widgetParams: {
            game,
            rawError: error,
            log,
          },
          buttons: ["ok"],
        })
      )
    );
  };

  const onInstallLocationChange = (item: InstallLocationOption) => {
    if (item.value === InstallLocationOptionAdd) {
      dispatch(actions.addInstallLocation({ wind: ambientWind() }));
      return;
    }

    setPickedInstallLocationId(item.value);
    dispatch(
      actions.updatePreferences({
        defaultInstallLocation: item.value,
      })
    );
  };

  const onUploadChange = (item: UploadOption) => {
    const id = item.value;
    if (typeof id !== "number") {
      // group headers aren't selectable, but let's be safe
      return;
    }
    setPickedUploadId(id);
    loadPlanInfo(id);
  };

  // same menu as right-clicking the cover, but discoverable
  const onMoreActions = (ev: React.MouseEvent<HTMLButtonElement>) => {
    ev.preventDefault();
    dispatch(
      actions.openGameContextMenu({
        wind: ambientWind(),
        clientX: ev.clientX,
        clientY: ev.clientY,
        game,
        showAdoptInstall: true,
      })
    );
  };

  const onInstall = () => {
    close();
    doAsync(async () => {
      const upload = pickedUpload;
      if (!upload) {
        // canInstall prevents this, but the modal is already closed by the
        // time we get here
        rendererLogger.warn(
          `No upload matching ${pickedUploadId}, not queuing install`
        );
        return;
      }
      const logger = recordingLogger(rendererLogger);
      logger.info(`Queuing install for ${game.url}...`);
      try {
        await rcall(
          messages.InstallQueue,
          {
            reason: DownloadReason.Install,
            installLocationId: pickedInstallLocationId,
            game,
            upload,
            build: upload.build,
            queueDownload: true,
            fastQueue: true,
            // scopes bundle ownership materialization to the active profile
            // (omitted when logged out, butler falls back)
            profileId,
          },
          [hookLogging(logger)]
        );
        logger.info(`Queued!`);
        dispatch(actions.downloadQueued({}));
      } catch (e) {
        logger.error(`While queuing download: ${getErrorStack(e)}`);
        showError(e, logger.getLog());
      }
    });
  };

  return (
    <PlanInstallDiv>
      <WideBox>
        <BoxInner>
          <StandardGameCover game={game} showAdoptInstall disableLink />
          <FilterSpacer />
          <StandardGameDesc game={game} disableLink />
          <FilterSpacer />
        </BoxInner>
        <MoreActionsButton
          type="button"
          className="plan-install--more-actions"
          onClick={onMoreActions}
        >
          <Icon icon="more_vert" />
          {T(_("plan_install.more_actions"))}
        </MoreActionsButton>
      </WideBox>
      <SelectGroup>
        <SelectHeader>{T(_("plan_install.select_upload"))}</SelectHeader>
        <SimpleSelect
          onChange={onUploadChange}
          value={uploadOptions.find((o) => o.value === pickedUploadId)}
          options={uploadOptions}
          OptionComponent={UploadOptionComponent}
          isLoading={busy}
        />
      </SelectGroup>
      <SelectGroup>
        <SelectHeader>
          {T(_("plan_install.select_install_location"))}
        </SelectHeader>
        <SimpleSelect
          onChange={onInstallLocationChange}
          value={locationOptions.find(
            (o) => o.value === pickedInstallLocationId
          )}
          options={locationOptions}
          OptionComponent={InstallLocationOptionComponent}
        />
      </SelectGroup>

      <Filler />
      {busy ? (
        <ComputingSpace />
      ) : shownError ? (
        <PlanError
          error={shownError}
          onShowError={() => showError(shownError, (error && log) || "")}
        />
      ) : (
        <PlanDetails
          uploads={uploads}
          incompatibleUploads={incompatibleUploads}
          pickedUpload={pickedUpload}
          pickedIsIncompatible={pickedIsIncompatible}
          infoBusy={infoBusy}
          info={info}
          installLocation={pickedInstallLocation}
        />
      )}
      <Filler />
      <ModalButtons>
        <Button onClick={close}>{T(["prompt.action.cancel"])}</Button>
        <Filler />
        <Button
          disabled={!canInstall}
          icon="install"
          primary={!pickedIsIncompatible}
          onClick={onInstall}
          id={canInstall ? "modal-install-now" : undefined}
        >
          {pickedIsIncompatible
            ? T(_("plan_install.install_anyway"))
            : T(["grid.item.install"])}
        </Button>
      </ModalButtons>
    </PlanInstallDiv>
  );
};

export default PlanInstall;
