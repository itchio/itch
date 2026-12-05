import React from "react";
import styles from "renderer/basics/Cover/GifMarker.module.css";

interface Props {
  label?: string | JSX.Element | JSX.Element[];
}

const GifMarker = ({ label = "GIF" }: Props) => {
  return <span className={styles.gifMarker}>{label}</span>;
};

export default React.memo(GifMarker);
