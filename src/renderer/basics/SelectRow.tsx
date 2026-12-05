import { LocalizedString } from "common/types";
import React from "react";
import { useIntl } from "react-intl";
import { TString } from "renderer/t";
import styles from "renderer/basics/SelectRow.module.css";

export interface SelectOption {
  label: LocalizedString;
  value: string;
}

interface Props {
  options: SelectOption[];
  value?: string;
  onChange?(value: string): void;
}

/**
 * A drop-down you can select from
 */
const SelectRow = ({ options, value, onChange }: Props) => {
  const intl = useIntl();

  return (
    <div className={styles.selectRow}>
      <select
        className={styles.select}
        value={value}
        onChange={(event) => onChange?.(event.currentTarget.value)}
      >
        {options.map((option, index) => (
          <option key={index} value={option.value}>
            {TString(intl, option.label)}
          </option>
        ))}
      </select>
    </div>
  );
};

export default SelectRow;
