import { actions } from "common/actions";
import { Game } from "common/butlerd/messages";
import { ModalWidgetProps } from "common/modals";
import { PushBuildParams, PushBuildResponse } from "common/modals/types";
import { useIntl } from "react-intl";
import { ambientNavigation, ambientWind } from "common/util/navigation";
import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import Checkbox from "renderer/basics/Checkbox";
import Input from "renderer/basics/Input";
import { useAppDispatch, useAppSelector } from "renderer/hooks/redux";
import { ModalWidgetDiv } from "renderer/modal-widgets/styles";
import ChannelList from "renderer/modal-widgets/PushBuild/ChannelList";
import GamePicker from "renderer/modal-widgets/PushBuild/GamePicker";
import PushBar from "renderer/modal-widgets/PushBuild/PushBar";
import RecentFolders from "renderer/modal-widgets/PushBuild/RecentFolders";
import ReviewPanel from "renderer/modal-widgets/PushBuild/ReviewPanel";
import SourcePicker from "renderer/modal-widgets/PushBuild/SourcePicker";
import { targetForGame } from "renderer/modal-widgets/PushBuild/target";
import { T, TString, _ } from "renderer/t";
import styles from "./PushBuild.module.css";

type Props = ModalWidgetProps<PushBuildParams, PushBuildResponse>;

/** The project a build is pushed to. */
interface PickedGame {
  gameId: number;
  /** Display snapshot for the synthetic in-flight row in the dashboard. */
  gameTitle: string | null;
  gameCoverUrl: string | null;
  gameStillCoverUrl: string | null;
  /** wharf target ("user/slug") derived from the picked Game */
  target: string | null;
}

function pickGame(game: Game): PickedGame {
  return {
    gameId: game.id,
    gameTitle: game.title ?? null,
    gameCoverUrl: game.coverUrl ?? null,
    gameStillCoverUrl: game.stillCoverUrl ?? null,
    target: targetForGame(game),
  };
}

const PushBuild = ({ modal }: Props) => {
  const intl = useIntl();
  const dispatch = useAppDispatch();
  const profile = useAppSelector((rs) => rs.profile.profile);
  // only the id and status, progress ticks should not render the whole form
  const previewId = useAppSelector((rs) => rs.upload.currentPreview?.id);
  const previewStatus = useAppSelector(
    (rs) => rs.upload.currentPreview?.status
  );
  // the active tab is already showing itch://upload
  const onUploadPage = useAppSelector((rs) => {
    const tab = ambientNavigation(rs).tab;
    const instance = rs.winds[ambientWind()].tabInstances[tab];
    return instance?.location?.internalPage === "upload";
  });

  const { prefilledChannel, prefilledGame } = modal.widgetParams;
  const [game, setGame] = useState<PickedGame | null>(() =>
    prefilledGame ? pickGame(prefilledGame) : null
  );
  const [channel, setChannel] = useState<string | null>(
    prefilledChannel ?? null
  );
  const [src, setSrc] = useState<string | null>(null);
  // Optional --userversion string. Empty string is treated as unset.
  const [userVersion, setUserVersion] = useState("");
  // Mark a brand-new channel as hidden on creation. Only meaningful
  // (and only surfaced) when the typed channel name isn't already in
  // existingChannels.
  const [hidden, setHidden] = useState(false);
  // Names of channels that already exist for the current target, as
  // reported by ChannelList once Publish.ListChannels resolves. null
  // while loading or before a target is picked.
  const [existingChannels, setExistingChannels] =
    useState<ReadonlySet<string> | null>(null);
  // True after the user clicked Push without a successful preview backing
  // the current form. The next Push click pushes for real. Reset on form
  // edits, on Preview click, and once a preview completes successfully.
  const [pendingPushConfirm, setPendingPushConfirm] = useState(false);

  // Once a preview lands successfully, clear the "you didn't preview"
  // confirm — the next Push click should be unblocked.
  const previewDone = previewStatus === "done";
  useEffect(() => {
    if (previewDone) {
      setPendingPushConfirm(false);
    }
  }, [previewDone, pendingPushConfirm]);

  // for the unmount cleanup, which has to see the preview of that moment
  const latestPreview = useRef({ id: previewId, status: previewStatus });
  useLayoutEffect(() => {
    latestPreview.current = { id: previewId, status: previewStatus };
  });

  // Cancel any in-flight preview, drop the slot, and reset the
  // push-confirm step. Called from preview-affecting field-change handlers
  // so a stale comparison or stale "I confirmed" state can never be acted
  // on for source changes, and on unmount so closing the modal mid-preview
  // doesn't leak a worker.
  const discardPreview = useCallback(() => {
    const { id, status } = latestPreview.current;
    if (id && status === "running") {
      dispatch(actions.cancelPreview({ id }));
    }
    if (id) {
      dispatch(actions.clearPreview({}));
    }
    setPendingPushConfirm(false);
  }, [dispatch]);

  useLayoutEffect(() => discardPreview, [discardPreview]);

  if (!profile) return null;

  const onPushStarted = () => {
    if (!onUploadPage) {
      dispatch(actions.navigate({ wind: ambientWind(), url: "itch://upload" }));
    }
    dispatch(
      actions.closeModal({
        wind: ambientWind(),
        id: modal.id,
        action: actions.modalResponse({}),
      })
    );
  };

  const onGameChange = (game: Game | null) => {
    discardPreview();
    setGame(game ? pickGame(game) : null);
    setChannel(null);
    // The set is per-target; drop it so the next target's load resets
    // the new-channel detection cleanly.
    setExistingChannels(null);
    setHidden(false);
  };

  const onChannelChange = (channel: string | null) => {
    discardPreview();
    setChannel(channel);
    // Reset the hidden toggle on every channel switch — its applicability
    // depends on whether the new channel is brand-new, and conservatively
    // turning it off avoids leaking a stale "hide" intent across edits.
    setHidden(false);
  };

  const onSrcChange = (src: string | null) => {
    discardPreview();
    setSrc(src);
  };

  const target = game?.target ?? null;

  // The hidden-on-creation toggle only makes sense for channels that
  // don't yet exist. We hide the row entirely until ListChannels has
  // resolved so we don't flash the option while the channel set is
  // unknown — better to omit briefly than to show a misleading toggle.
  const isNewChannel =
    !!channel && existingChannels !== null && !existingChannels.has(channel);

  return (
    <ModalWidgetDiv className={styles.dialog}>
      <p className={styles.subtitle}>{T(_("upload.subtitle_modal"))}</p>

      <GamePicker
        profile={profile}
        selectedGameId={game?.gameId ?? null}
        onChange={onGameChange}
      />

      <ChannelList
        key={target ?? ""}
        target={target}
        profileId={profile.id}
        selectedChannel={channel}
        onChange={onChannelChange}
        onExistingChannels={setExistingChannels}
      />

      <SourcePicker src={src} onChange={onSrcChange} />

      <RecentFolders selectedPath={src} onPick={onSrcChange} />

      <div className={styles.options}>
        <label className={styles.versionLabel}>
          <span>{T(_("upload.user_version"))}</span>
          <Input
            className={styles.versionInput}
            type="text"
            placeholder={TString(intl, _("upload.user_version_placeholder"))}
            value={userVersion}
            onChange={(ev) => setUserVersion(ev.target.value)}
          />
        </label>
        {isNewChannel ? (
          <label
            className={styles.hiddenLabel}
            title={TString(intl, _("upload.hidden_on_creation_hint"))}
          >
            <Checkbox
              checked={hidden}
              onChange={(ev) => setHidden(ev.target.checked)}
            />
            <span>{T(_("upload.hidden_on_creation"))}</span>
          </label>
        ) : null}
      </div>

      <ReviewPanel pendingPushConfirm={pendingPushConfirm} />

      <PushBar
        gameId={game?.gameId ?? null}
        gameTitle={game?.gameTitle ?? null}
        gameCoverUrl={game?.gameCoverUrl ?? null}
        gameStillCoverUrl={game?.gameStillCoverUrl ?? null}
        target={target}
        channel={channel}
        src={src}
        userVersion={userVersion}
        hidden={isNewChannel ? hidden : false}
        pendingPushConfirm={pendingPushConfirm}
        onSetPendingPushConfirm={setPendingPushConfirm}
        onPushStarted={onPushStarted}
      />
    </ModalWidgetDiv>
  );
};

export default PushBuild;
