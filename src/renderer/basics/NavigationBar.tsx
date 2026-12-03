import { actions } from "common/actions";
import { ambientTab, ambientWind } from "common/util/navigation";
import { ITCH_URL_RE, isItchioOrigin } from "common/constants/urls";
import { transformUrl } from "renderer/util/url";
import React, { useEffect, useRef, useState } from "react";
import IconButton from "renderer/basics/IconButton";
import * as styles from "renderer/styles";
import styled, { controlHeight, css } from "renderer/styles";
import { useAppDispatch, useAppSelector } from "renderer/hooks/redux";
import { useTab } from "renderer/hooks/useTab";
import { useWatcher } from "renderer/hooks/useWatcher";
import { _ } from "renderer/t";
import {
  dispatchTabEvolve,
  dispatchTabReloaded,
  dispatchTabStop,
  dispatchOpenTabBackHistory,
  dispatchTabGoBack,
  dispatchOpenTabForwardHistory,
  dispatchTabGoForward,
} from "renderer/helpers/tab-utils";

const HTTPS_RE = /^https:\/\//;
const HTTP_RE = /^http:\/\//;
const ITCH_RE = /^itch:\/\//;

const NavigationBarDiv = styled.div`
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 4px;

  flex-grow: 1;
  flex-shrink: 1;
  overflow: hidden;
`;

const addressBorderWidth = 1;

const browserAddressStyle = css`
  ${styles.singleLine};
  height: 100%;
  line-height: ${controlHeight - addressBorderWidth * 2}px;
  border-radius: 2px;
  font-size: 14px;
  text-shadow: 0 0 1px black;
  padding: 0;
  padding-left: 8px;
  padding-right: 12px;
  width: 100%;
  color: #fdfdfd;

  border: ${addressBorderWidth}px solid transparent;
  background: rgba(255, 255, 255, 0.1);
  box-shadow: none;

  &:focus {
    outline: none;
  }
`;

const AddressWrapper = styled.div`
  height: ${controlHeight}px;
  flex-grow: 1;
  min-width: 0;
`;

const AddressInput = styled.input`
  ${browserAddressStyle};

  /* only rendered while editing, so the focused border is unconditional */
  border-color: rgba(255, 255, 255, 0.4);
  text-shadow: 0 0 1px transparent;
  color: white;
`;

const AddressDiv = styled.div`
  ${browserAddressStyle};

  .security-theater-bit {
    color: rgb(138, 175, 115);
  }

  .fluff-bit {
    color: rgb(148, 184, 218);
  }
`;

const Url = ({ url }: { url: string | undefined }) => {
  if (!url) {
    return null;
  }

  if (HTTPS_RE.test(url)) {
    return (
      <span>
        <span className="security-theater-bit">{"https://"}</span>
        {url.replace(HTTPS_RE, "")}
      </span>
    );
  }

  if (ITCH_RE.test(url)) {
    return (
      <span>
        <span className="fluff-bit">{"itch://"}</span>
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
  const url = useAppSelector((rs) => ambientTab(rs, { tab }).location?.url);
  const internalPage = useAppSelector(
    (rs) => ambientTab(rs, { tab }).location?.internalPage
  );

  // a new tab starts with the address ready to type in
  const [editing, setEditing] = useState(internalPage === "new-tab");
  const input = useRef<HTMLInputElement>(null);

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
    }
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
      const url = transformUrl(e.currentTarget.value);

      // If the supplied url is external to itch, then
      // open in a new external browser window
      if (isItchioOrigin(url) || ITCH_URL_RE.test(url)) {
        dispatchTabEvolve({ tab, dispatch }, { url, replace: false });
      } else {
        dispatch(actions.openInExternalBrowser({ url }));
      }
      setEditing(false);
    } else if (e.key === "Escape") {
      e.preventDefault();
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
      <AddressWrapper>
        {editing ? (
          <AddressInput
            className="browser-address"
            type="search"
            ref={input}
            defaultValue={url}
            onKeyDown={onKeyDown}
            onBlur={() => input.current?.setSelectionRange(0, 0)}
          />
        ) : (
          <AddressDiv
            className="browser-address"
            onClick={() => setEditing(true)}
          >
            <Url url={url} />
          </AddressDiv>
        )}
      </AddressWrapper>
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
    <NavigationBarDiv>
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
    </NavigationBarDiv>
  );
};

export default NavigationBar;
