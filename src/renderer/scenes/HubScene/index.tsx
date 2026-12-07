import { ExtendedWindow } from "common/types";
import React from "react";
import Meats from "renderer/scenes/HubScene/Meats";
import Sidebar from "renderer/scenes/HubScene/Sidebar/Sidebar";
import styles from "./HubScene.module.css";

const HubScene = () => {
  const iw = (window as unknown as ExtendedWindow).windSpec;

  return (
    <div className={styles.hub}>
      {iw.role == "main" ? <Sidebar /> : null}
      <Meats />
    </div>
  );
};

// Layout renders again when modals open, which changes nothing in here
export default React.memo(HubScene);
