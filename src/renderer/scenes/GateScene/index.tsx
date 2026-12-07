import React, { useState } from "react";
import Filler from "renderer/basics/Filler";
import TitleBar from "renderer/basics/TitleBar";
import { useAppSelector } from "renderer/hooks/redux";
import BlockingOperation from "renderer/scenes/GateScene/BlockingOperation";
import LoginScreen from "renderer/scenes/GateScene/LoginScreen";
import LogoIndicator from "renderer/scenes/GateScene/LogoIndicator";
import styles from "renderer/scenes/GateScene/GateScene.module.css";

const GateScene = () => {
  // setup (butler install) comes first, then whatever login is waiting on
  const blockingOperation = useAppSelector((rs) =>
    rs.setup.done
      ? rs.profile.login.blockingOperation
      : rs.setup.blockingOperation
  );
  // LoginScreen unmounts during a login attempt
  const [showLegacy, setShowLegacy] = useState(false);

  return (
    <div className={styles.gate}>
      <TitleBar tab="login" />
      <LogoIndicator />
      <Filler />
      <section className={styles.crux}>
        {blockingOperation ? (
          <BlockingOperation blockingOperation={blockingOperation} />
        ) : (
          <LoginScreen showLegacy={showLegacy} setShowLegacy={setShowLegacy} />
        )}
      </section>
      <Filler />
    </div>
  );
};

export default GateScene;
