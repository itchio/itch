import React from "react";
import classNames from "classnames";
import styles from "renderer/basics/Checkbox.module.css";

interface Props {
  checked: boolean;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  disabled?: boolean;
  id?: string;
  className?: string;
}

export default function Checkbox(props: Props) {
  const { checked, onChange, disabled, id, className } = props;
  return (
    <span className={classNames(styles.checkbox, className)}>
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        disabled={disabled}
        id={id}
      />
      <span className={styles.box} aria-hidden>
        {checked ? (
          <svg width="10" height="10" viewBox="0 0 10 10">
            <path d="M1.6 5.4 L4.1 7.9 L8.5 2.5" />
          </svg>
        ) : null}
      </span>
    </span>
  );
}
