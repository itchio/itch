import { darken, lighten } from "polished";
import React from "react";
import { actions } from "common/actions";
import uuid from "common/util/uuid";
import Button from "renderer/basics/Button";
import { useAppDispatch, useAppSelector } from "renderer/hooks/redux";
import styled from "renderer/styles";
import { T, _ } from "renderer/t";

const Wrapper = styled.div`
  margin-top: 16px;
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 12px;

  > .push-button {
    margin-left: auto;
  }

  /* Confirm-needed state on the Push button: amber wash so it reads as
   *  "you're confirming a non-default action" instead of "primary push". */
  > .push-button.confirming {
    background-image: linear-gradient(
      10deg,
      ${(props) => darken(0.18, props.theme.caution)},
      ${(props) => props.theme.caution}
    );
    border-color: ${(props) => lighten(0.08, props.theme.caution)};
  }
`;

interface Props {
  gameId: number | null;
  /** Snapshot fields from the picked game, forwarded into startPush so the
   *  synthetic in-flight row in the dashboard can render the project. */
  gameTitle: string | null;
  gameCoverUrl: string | null;
  gameStillCoverUrl: string | null;
  /** wharf target in user/slug form, or null if not ready */
  target: string | null;
  channel: string | null;
  src: string | null;
  /** Raw userVersion from the form. Empty string is normalised to undefined
   *  before dispatch so butler keeps its auto-incrementing default. */
  userVersion: string;
  /** Already gated by the dialog to "channel doesn't yet exist" — passed
   *  straight through to startPush. */
  hidden: boolean;
  /** True after a first Push click without a successful preview backing
   *  the form. Lifted to the dialog so ReviewPanel can show a matching
   *  warning. */
  pendingPushConfirm: boolean;
  onSetPendingPushConfirm: (v: boolean) => void;
  /** Optional: called after a successful startPush dispatch. The modal
   *  uses this to close itself once the push is in flight; the dashboard
   *  takes over showing live progress on the matching row. */
  onPushStarted?: () => void;
}

const PushBar = ({
  gameId,
  gameTitle,
  gameCoverUrl,
  gameStillCoverUrl,
  target,
  channel,
  src,
  userVersion,
  hidden,
  pendingPushConfirm,
  onSetPendingPushConfirm,
  onPushStarted,
}: Props) => {
  const dispatch = useAppDispatch();
  const previewStatus = useAppSelector(
    (rs) => rs.upload.currentPreview?.status
  );

  const fieldsReady = !!(gameId && target && channel && src);
  const previewRunning = previewStatus === "running";
  const disabled = !fieldsReady || previewRunning;

  const previewBackingPush = previewStatus === "done";
  const confirming = pendingPushConfirm && !previewBackingPush;

  const onPreview = () => {
    if (!target || !channel || !src) return;
    // Taking the safe path clears the confirm-step regardless of whether
    // the preview ultimately succeeds — the user has signalled intent.
    onSetPendingPushConfirm(false);
    dispatch(
      actions.startPreview({
        id: uuid(),
        target,
        channel,
        src,
      })
    );
  };

  const onPush = () => {
    if (!gameId || !target || !channel || !src) return;

    // Two-click confirm: the first click lights up the warning state in
    // the Review panel + relabels this button. Preview-affecting edits /
    // Preview-click / preview-completion all reset pendingPushConfirm in the
    // dialog, so the confirm decision can't go stale for source changes.
    if (!previewBackingPush && !pendingPushConfirm) {
      onSetPendingPushConfirm(true);
      return;
    }

    dispatch(
      actions.startPush({
        jobId: uuid(),
        createdAt: Date.now(),
        gameId,
        gameTitle: gameTitle ?? undefined,
        gameCoverUrl: gameCoverUrl ?? undefined,
        gameStillCoverUrl: gameStillCoverUrl ?? undefined,
        target,
        channel,
        src,
        userVersion: userVersion.trim() || undefined,
        hidden: hidden || undefined,
      })
    );
    onPushStarted?.();
  };

  return (
    <Wrapper>
      <Button
        className="preview-button"
        icon="visibility"
        disabled={disabled}
        onClick={onPreview}
      >
        {T(_("upload.preview"))}
      </Button>
      <Button
        className={confirming ? "push-button confirming" : "push-button"}
        primary={!confirming}
        icon={confirming ? "warning" : "upload"}
        disabled={disabled}
        onClick={onPush}
      >
        {T(_(confirming ? "upload.push_without_preview" : "upload.push"))}
      </Button>
    </Wrapper>
  );
};

export default PushBar;
