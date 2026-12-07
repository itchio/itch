import { actions } from "common/actions";
import { Profile } from "common/butlerd/messages";
import React from "react";
import IconButton from "renderer/basics/IconButton";
import TimeAgo from "renderer/basics/TimeAgo";
import { useAppDispatch } from "renderer/hooks/redux";
import modals from "renderer/modals";
import { T } from "renderer/t";
import { getUserCoverURL } from "renderer/util/get-user-cover-url";
import classNames from "classnames";
import shared from "renderer/shared.module.css";
import styles from "renderer/scenes/GateScene/RememberedProfiles/RememberedProfile.module.css";

interface Props {
  profile: Profile;
}

const RememberedProfile = ({ profile }: Props) => {
  const dispatch = useAppDispatch();
  const { user } = profile;
  const { username, displayName } = user;
  const coverUrl = getUserCoverURL(user);

  const useThisProfile = () => {
    dispatch(actions.useSavedLogin({ profile }));
  };

  const onForget = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();

    dispatch(
      actions.openModal(
        modals.naked.make({
          wind: "root",
          title: ["prompt.forget_session.title"],
          message: ["prompt.forget_session.message", { username }],
          detail: ["prompt.forget_session.detail"],
          buttons: [
            {
              id: "modal-forget-profile",
              label: ["prompt.forget_session.action"],
              action: actions.forgetProfile({ profile }),
              icon: "cross",
            },
            "cancel",
          ],
          widgetParams: null,
        })
      )
    );
  };

  return (
    <div className={styles.profile}>
      <button
        className={classNames(shared.resetButton, styles.use)}
        onClick={useThisProfile}
      >
        <img className={styles.avatar} src={coverUrl} />
        <div className={styles.text}>
          <p className={styles.username}>{displayName || username}</p>
          <p className={styles.lastConnected}>
            {T(["login.remembered_session.last_connected"])}{" "}
            <TimeAgo date={profile.lastConnected} />
          </p>
        </div>
      </button>
      <IconButton
        icon="cross"
        data-rh-at="left"
        data-rh={JSON.stringify(["prompt.forget_session.action"])}
        onClick={onForget}
      />
    </div>
  );
};

export default React.memo(RememberedProfile);
