import React from "react";
import styles from "renderer/scenes/GateScene/Links.module.css";

/** the row of text links under the login form or the remembered profiles */
const Links = ({ children }: { children: React.ReactNode }) => (
  <div className={styles.links}>{children}</div>
);

export default Links;
