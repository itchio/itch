import React from "react";
import styles from "renderer/pages/common/FilterInput.module.css";

interface Props extends React.InputHTMLAttributes<HTMLInputElement> {}

export default (props: Props) => (
  <input type="search" {...props} className={styles.filterInput} />
);
