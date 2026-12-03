import { useragent } from "renderer/bridge";
import { ambientTab } from "common/util/navigation";
import { partitionForUser } from "common/util/partition-for-user";
import React, { useCallback, useEffect, useRef } from "react";
import {
  dispatchTabGotWebContents,
  dispatchTabLoadingStateChanged,
  dispatchTabLosingWebContents,
} from "renderer/helpers/tab-utils";
import { useAppDispatch, useAppSelector } from "renderer/hooks/redux";
import { useTab } from "renderer/hooks/useTab";
import BrowserBar from "renderer/pages/BrowserPage/BrowserBar";
import BrowserContext from "renderer/pages/BrowserPage/BrowserContext";
import DisabledBrowser from "renderer/pages/BrowserPage/DisabledBrowser";
import { MeatProps } from "renderer/scenes/HubScene/Meats/types";
import styled, * as styles from "renderer/styles";

const BrowserPageDiv = styled.div`
  ${styles.meat};
`;

const BrowserMain = styled.div`
  flex-grow: 1;
  display: flex;
  flex-direction: row;
  position: relative;
`;

const WebviewShell = styled.div`
  background-color: ${(props) => props.theme.breadBackground};
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;

  webview {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
    background: ${(props) => props.theme.breadBackground};
  }
`;

const BrowserPage = ({ visible }: MeatProps) => {
  const tab = useTab();
  const dispatch = useAppDispatch();
  const sleepy = useAppSelector((rs) => ambientTab(rs, { tab }).sleepy);
  const disableBrowser = useAppSelector((rs) => rs.preferences.disableBrowser);
  const partition = useAppSelector((rs) =>
    // partitionForUser falls back to an "anonymous" partition
    // when there's no profile (empty user id)
    partitionForUser(String(rs.profile.profile?.id ?? ""))
  );

  const wasDisabled = useRef(disableBrowser);
  useEffect(() => {
    if (disableBrowser && !wasDisabled.current) {
      // the webview is gone, nothing will report that loading stopped
      dispatchTabLoadingStateChanged({ tab, dispatch }, false);
    }
    wasDisabled.current = disableBrowser;
  }, [disableBrowser]);

  useEffect(
    () => () => dispatchTabLosingWebContents({ tab, dispatch }),
    [tab, dispatch]
  );

  // stops waiting for dom-ready on the current webview
  const forgetWebview = useRef<(() => void) | null>(null);

  // has to keep its identity, React calls a new ref callback on every render
  const gotWebview = useCallback(
    (wv: Electron.WebviewTag | null) => {
      forgetWebview.current?.();
      forgetWebview.current = null;
      if (!wv) {
        dispatchTabLosingWebContents({ tab, dispatch });
        return;
      }
      const onDomReady = () => {
        wv.removeEventListener("dom-ready", onDomReady);
        forgetWebview.current = null;
        dispatchTabGotWebContents({ tab, dispatch }, wv.getWebContentsId());
      };
      wv.addEventListener("dom-ready", onDomReady);
      forgetWebview.current = () =>
        wv.removeEventListener("dom-ready", onDomReady);
    },
    [tab, dispatch]
  );

  if (sleepy && !visible) {
    return null;
  }

  return (
    <BrowserPageDiv>
      <BrowserBar />
      <BrowserMain>
        <WebviewShell>
          {disableBrowser ? (
            <DisabledBrowser />
          ) : (
            <webview
              // @ts-ignore (the provided React types want bool, but it really takes a boolean string)
              allowpopups="true"
              src="about:blank"
              ref={gotWebview}
              partition={partition}
              useragent={useragent.userAgent()}
            />
          )}
        </WebviewShell>
      </BrowserMain>
      <BrowserContext />
    </BrowserPageDiv>
  );
};

export default BrowserPage;
