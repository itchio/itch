import classNames from "classnames";
import { ambientWind } from "common/util/navigation";
import React from "react";
import HintTooltip from "renderer/App/HintTooltip";
import NonLocalIndicator from "renderer/App/Layout/NonLocalIndicator";
import StatusBar from "renderer/App/Layout/StatusBar";
import { useAppSelector } from "renderer/hooks/redux";
import { ProfileProvider } from "renderer/hooks/useProfile";
import styled, * as styles from "renderer/styles";
import GateScene from "renderer/scenes/GateScene";
import HubScene from "renderer/scenes/HubScene";

const LayoutContainer = styled.div`
  background: ${(props) => props.theme.baseBackground};
  color: ${(props) => props.theme.baseText};
  font-size: ${(props) => props.theme.fontSizes.baseText};

  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;

  &:not(.maximized) {
    ${styles.windowBorder};
  }

  &,
  input {
    font-family: LatoWeb, sans-serif;
  }
`;

/**
 * Top-level component in the app, decides which page to show
 */
const Layout = () => {
  const maximized = useAppSelector(
    (rs) => rs.winds[ambientWind()]?.native.maximized ?? false
  );
  const focused = useAppSelector(
    (rs) => rs.winds[ambientWind()]?.native.focused ?? false
  );
  const hasModal = useAppSelector(
    (rs) => (rs.winds[ambientWind()]?.modals.length ?? 0) > 0
  );
  const setupDone = useAppSelector((rs) => rs.setup.done);
  const profile = useAppSelector((rs) => rs.profile.profile);

  return (
    <LayoutContainer className={classNames({ maximized, focused })}>
      {setupDone && profile ? (
        <ProfileProvider value={profile}>
          <HubScene />
        </ProfileProvider>
      ) : (
        <GateScene />
      )}
      {ambientWind() === "root" ? <StatusBar /> : null}
      {/* while a modal is open, its own HintTooltip instance takes
          over: this one would shine through the translucent backdrop */}
      {hasModal ? null : <HintTooltip />}
      <NonLocalIndicator />
    </LayoutContainer>
  );
};

export default Layout;
