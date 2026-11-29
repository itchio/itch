import React from "react";
import { BaseOptionType } from "renderer/basics/SimpleSelect";
import styled from "renderer/styles";
import { T } from "renderer/t";

export interface OptionComponentProps<OptionType> {
  option: OptionType;
}

const DefaultOptionDiv = styled.div`
  display: flex;
  flex-flow: row;
  align-items: center;
`;

const DefaultOptionComponent = <OptionType extends BaseOptionType>({
  option,
}: OptionComponentProps<OptionType>) => (
  <DefaultOptionDiv>{T(option.label)}</DefaultOptionDiv>
);

export default DefaultOptionComponent;
