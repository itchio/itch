import React, { useState } from "react";
import Filler from "renderer/basics/Filler";
import TitleBar from "renderer/basics/TitleBar";
import { useAppSelector } from "renderer/hooks/redux";
import BlockingOperation from "renderer/scenes/GateScene/BlockingOperation";
import LoginScreen from "renderer/scenes/GateScene/LoginScreen";
import LogoIndicator from "renderer/scenes/GateScene/LogoIndicator";
import styled from "renderer/styles";

const GateSceneDiv = styled.div`
  display: flex;
  flex-direction: column;
  justify-content: space-around;
  align-items: center;
  height: 100%;

  .crux {
    flex-grow: 1;
    display: flex;
    flex-direction: column;
    align-self: stretch;
    align-items: center;
  }
`;

const GateScene = () => {
  // setup (butler install) comes first, then whatever login is waiting on
  const blockingOperation = useAppSelector((rs) =>
    rs.setup.done
      ? rs.profile.login.blockingOperation
      : rs.setup.blockingOperation
  );
  // kept here because LoginScreen is unmounted during a login attempt
  const [showLegacy, setShowLegacy] = useState(false);

  return (
    <GateSceneDiv>
      <TitleBar tab="login" />
      <LogoIndicator />
      <Filler />
      <section className="crux">
        {blockingOperation ? (
          <BlockingOperation blockingOperation={blockingOperation} />
        ) : (
          <LoginScreen showLegacy={showLegacy} setShowLegacy={setShowLegacy} />
        )}
      </section>
      <Filler />
    </GateSceneDiv>
  );
};

export default GateScene;
