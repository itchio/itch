import { actions } from "common/actions";
import { ambientTab, ambientWind } from "common/util/navigation";
import { ITCH_URL_RE, isItchioOrigin } from "common/constants/urls";
import { transformUrl } from "renderer/util/url";
import { useIntl } from "react-intl";
import React, { useEffect, useRef, useState } from "react";
import IconButton from "renderer/basics/IconButton";
import { useAppDispatch, useAppSelector } from "renderer/hooks/redux";
import { useTab } from "renderer/hooks/useTab";
import { useWatcher } from "renderer/hooks/useWatcher";
import { TString, _ } from "renderer/t";
import {
  dispatchTabEvolve,
  dispatchTabReloaded,
  dispatchTabStop,
  dispatchOpenTabBackHistory,
  dispatchTabGoBack,
  dispatchOpenTabForwardHistory,
  dispatchTabGoForward,
} from "renderer/helpers/tab-utils";
import classNames from "classnames";
import shared from "renderer/shared.module.css";
import styles from "renderer/basics/NavigationBar.module.css";

const HTTPS_RE = /^https:\/\//;
const HTTP_RE = /^http:\/\//;
const ITCH_RE = /^itch:\/\//;

const Url = ({ url }: { url: string | undefined }) => {
  if (!url) {
    return null;
  }

  if (HTTPS_RE.test(url)) {
    return (
      <span>
        <span className={styles.securityTheaterBit}>{"https://"}</span>
        {url.replace(HTTPS_RE, "")}
      </span>
    );
  }

  if (ITCH_RE.test(url)) {
    return (
      <span>
        <span className={styles.fluffBit}>{"itch://"}</span>
        {url.replace(ITCH_RE, "")}
      </span>
    );
  }

  if (!HTTP_RE.test(url)) {
    return null;
  }

  return <>{url}</>;
};

interface AddressBarProps {
  loading: boolean;
}

const AddressBar = ({ loading }: AddressBarProps) => {
  const tab = useTab();
  const dispatch = useAppDispatch();
  const intl = useIntl();
  const url = useAppSelector((rs) => ambientTab(rs, { tab }).location?.url);
  const internalPage = useAppSelector(
    (rs) => ambientTab(rs, { tab }).location?.internalPage
  );

  // a new tab starts with the address ready to type in
  const [editing, setEditing] = useState(internalPage === "new-tab");
  const input = useRef<HTMLInputElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  // set when the keyboard ends an edit, so focus isn't dropped with the input
  const refocus = useRef(false);

  // going somewhere else ends the edit
  const [lastUrl, setLastUrl] = useState(url);
  if (url !== lastUrl) {
    setLastUrl(url);
    setEditing(false);
  }

  useEffect(() => {
    if (editing) {
      input.current?.focus();
      input.current?.select();
    } else if (refocus.current) {
      button.current?.focus();
    }
    refocus.current = false;
  }, [editing]);

  useWatcher((w) => {
    w.on(actions.focusLocationBar, async (_store, action) => {
      if (action.payload.wind !== ambientWind()) {
        return;
      }
      if (action.payload.tab !== tab) {
        return;
      }
      setEditing(true);
      // already editing: the effect won't run again, select here
      input.current?.select();
    });

    w.on(actions.blurLocationBar, async () => {
      setEditing(false);
    });
  });

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      if (e.repeat) {
        // still held from opening the edit with the address button
        return;
      }
      const url = transformUrl(e.currentTarget.value);

      // If the supplied url is external to itch, then
      // open in a new external browser window
      if (isItchioOrigin(url) || ITCH_URL_RE.test(url)) {
        dispatchTabEvolve({ tab, dispatch }, { url, replace: false });
      } else {
        dispatch(actions.openInExternalBrowser({ url }));
      }
      refocus.current = true;
      setEditing(false);
    } else if (e.key === "Escape") {
      e.preventDefault();
      refocus.current = true;
      setEditing(false);
    }
  };

  return (
    <>
      {loading ? (
        <IconButton
          icon="cross"
          hint={_("browser.stop")}
          onClick={() => dispatchTabStop({ tab, dispatch })}
        />
      ) : (
        <IconButton
          icon="repeat"
          hint={_("browser.reload")}
          onClick={() => dispatchTabReloaded({ tab, dispatch })}
        />
      )}
      <div className={styles.addressWrapper}>
        {editing ? (
          <input
            className={classNames(
              shared.singleLine,
              styles.address,
              styles.addressInput,
              "browser-address"
            )}
            type="search"
            aria-label={TString(intl, ["browser.address"])}
            ref={input}
            defaultValue={url}
            onKeyDown={onKeyDown}
            onBlur={() => input.current?.setSelectionRange(0, 0)}
          />
        ) : (
          <button
            type="button"
            ref={button}
            className={classNames(
              shared.singleLine,
              styles.address,
              styles.addressButton,
              "browser-address"
            )}
            onClick={() => setEditing(true)}
          >
            <Url url={url} />
          </button>
        )}
      </div>
    </>
  );
};

interface Props {
  loading: boolean;
  showAddressBar?: boolean;
}

const NavigationBar = ({ loading, showAddressBar }: Props) => {
  const tab = useTab();
  const dispatch = useAppDispatch();
  const canGoBack = useAppSelector(
    (rs) => ambientTab(rs, { tab }).status?.canGoBack
  );
  const canGoForward = useAppSelector(
    (rs) => ambientTab(rs, { tab }).status?.canGoForward
  );

  const showBackHistory = (ev: React.MouseEvent) => {
    const { clientX, clientY } = ev;
    ev.preventDefault();
    dispatchOpenTabBackHistory({ tab, dispatch }, { clientX, clientY });
  };
  const showForwardHistory = (ev: React.MouseEvent) => {
    const { clientX, clientY } = ev;
    ev.preventDefault();
    dispatchOpenTabForwardHistory({ tab, dispatch }, { clientX, clientY });
  };

  return (
    <div className={styles.navigationBar}>
      <IconButton
        icon="arrow-left"
        hint={_("browser.back")}
        disabled={!canGoBack}
        onClick={() => dispatchTabGoBack({ tab, dispatch })}
        onContextMenu={showBackHistory}
      />
      <IconButton
        icon="arrow-right"
        hint={_("browser.forward")}
        disabled={!canGoForward}
        onClick={() => dispatchTabGoForward({ tab, dispatch })}
        onContextMenu={showForwardHistory}
      />
      {showAddressBar ? <AddressBar loading={loading} /> : null}
    </div>
  );
};

export default NavigationBar;
