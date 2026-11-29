import { LocalizedString } from "common/types";
import React from "react";
import { useIntl } from "react-intl";
import styled from "renderer/styles";
import { TString } from "renderer/t";

const SelectRowDiv = styled.div`
  display: inline-block;
`;

const Select = styled.select`
  border: none;
  padding: 6px 8px;
  margin-left: 2px;
  background: ${(props) => props.theme.itemBackground};
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 2px;
  color: ${(props) => props.theme.baseText};
  cursor: pointer;
  font-family: inherit;
  font-size: inherit;
`;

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
    <SelectRowDiv>
      <Select
        value={value}
        onChange={(event) => onChange?.(event.currentTarget.value)}
      >
        {options.map((option, index) => (
          <option key={index} value={option.value}>
            {TString(intl, option.label)}
          </option>
        ))}
      </Select>
    </SelectRowDiv>
  );
};

export default SelectRow;
