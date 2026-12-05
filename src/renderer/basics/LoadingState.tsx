import React from "react";
import Floater from "renderer/basics/Floater";
import styles from "renderer/basics/LoadingState.module.css";

export const LoadingStateDiv = ({
  children,
}: {
  children?: React.ReactNode;
}) => <div className={styles.loadingState}>{children}</div>;

const LoadingState = () => (
  <LoadingStateDiv>
    <Floater />
  </LoadingStateDiv>
);

export default LoadingState;
