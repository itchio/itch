import React, { useState } from "react";
import { useIntl } from "react-intl";
import * as messages from "common/butlerd/messages";
import { PublishChannel } from "common/butlerd/messages";
import ErrorState from "renderer/basics/ErrorState";
import Input from "renderer/basics/Input";
import LoadingState from "renderer/basics/LoadingState";
import { useButlerd } from "renderer/hooks/useButlerd";
import { T, TString, _ } from "renderer/t";
import classNames from "classnames";
import shared from "renderer/shared.module.css";
import styles from "./ChannelList.module.css";

function channelHeadLabel(ch: PublishChannel): string {
  const b = ch.head;
  if (!b) return "no builds yet";
  const v = b.userVersion?.trim();
  if (v) return v;
  if (b.version) return `v${b.version}`;
  return `build #${b.id}`;
}

interface ChannelsProps {
  target: string;
  profileId: number;
  selectedChannel: string | null;
  onPick: (channel: string) => void;
  onExistingChannels?: (names: ReadonlySet<string> | null) => void;
}

const Channels = ({
  target,
  profileId,
  selectedChannel,
  onPick,
  onExistingChannels,
}: ChannelsProps) => {
  const { loading, error, result } = useButlerd(
    messages.PublishListChannels,
    { profileId, target },
    {
      onResult: ({ channels }) => {
        onExistingChannels?.(channels ? new Set(Object.keys(channels)) : null);
      },
    }
  );

  if (loading && !result) {
    return <LoadingState />;
  }
  if (error) {
    return <ErrorState error={error} />;
  }

  const channels: PublishChannel[] = result?.channels
    ? Object.values(result.channels).sort((a, b) =>
        a.name.localeCompare(b.name)
      )
    : [];
  if (channels.length === 0) {
    return <div className={styles.empty}>{T(_("upload.no_channels"))}</div>;
  }

  return (
    <>
      {channels.map((ch) => (
        <button
          key={ch.name}
          type="button"
          className={classNames(
            shared.resetButton,
            styles.row,
            selectedChannel === ch.name && styles.active
          )}
          aria-pressed={selectedChannel === ch.name}
          onClick={() => onPick(ch.name)}
        >
          <div className={styles.name}>{ch.name}</div>
          <div className={styles.meta}>{channelHeadLabel(ch)}</div>
        </button>
      ))}
    </>
  );
};

interface Props {
  /** wharf target ("user/slug"), or null when no game is picked */
  target: string | null;
  profileId: number;
  selectedChannel: string | null;
  onChange: (channel: string | null) => void;
  /** Notifies the parent of the set of channel names that already exist
   *  for this target. The dialog uses this to decide whether the typed
   *  channel is new (and thus eligible for the "hidden on creation"
   *  toggle). null while the list is still loading or unavailable. */
  onExistingChannels?: (names: ReadonlySet<string> | null) => void;
}

const ChannelList = ({
  target,
  profileId,
  selectedChannel,
  onChange,
  onExistingChannels,
}: Props) => {
  const intl = useIntl();
  const [newChannel, setNewChannel] = useState("");

  if (!target) {
    return null;
  }

  const onPick = (channel: string) => {
    setNewChannel("");
    onChange(channel);
  };

  const onNewChannelChange = (ev: React.ChangeEvent<HTMLInputElement>) => {
    const v = ev.target.value;
    setNewChannel(v);
    onChange(v.trim() || null);
  };

  return (
    <div className={styles.channels}>
      <div className={styles.header}>{T(_("upload.pick_channel"))}</div>
      <Channels
        key={target}
        target={target}
        profileId={profileId}
        selectedChannel={selectedChannel}
        onPick={onPick}
        onExistingChannels={onExistingChannels}
      />
      <div className={styles.newChannel}>
        <Input
          className={styles.newChannelInput}
          type="text"
          placeholder={TString(intl, _("upload.new_channel_placeholder"))}
          value={newChannel}
          onChange={onNewChannelChange}
        />
      </div>
    </div>
  );
};

export default ChannelList;
