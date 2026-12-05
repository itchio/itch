import React from "react";
import { BaseOptionType } from "renderer/basics/SimpleSelect";
import { T } from "renderer/t";
import styles from "renderer/basics/SimpleSelect/DefaultOptionComponent.module.css";

export interface OptionComponentProps<OptionType> {
  option: OptionType;
}

const DefaultOptionComponent = <OptionType extends BaseOptionType>({
  option,
}: OptionComponentProps<OptionType>) => (
  <div className={styles.option}>{T(option.label)}</div>
);

export default DefaultOptionComponent;
