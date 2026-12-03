import classNames from "classnames";
import { LocalizedString } from "common/types";
import { ambientTab } from "common/util/navigation";
import React from "react";
import SimpleSelect, {
  Bar,
  BaseOptionType,
  IconWrapper,
} from "renderer/basics/SimpleSelect";
import { dispatchTabEvolve, urlWithParams } from "renderer/helpers/tab-utils";
import { useAppDispatch, useAppSelector } from "renderer/hooks/redux";
import { useTab } from "renderer/hooks/useTab";
import {
  FilterOptionIcon,
  optionButtonLike,
} from "renderer/pages/common/SortsAndFilters";
import styled from "renderer/styles";

const FilterDropdownDiv = styled.div`
  ${optionButtonLike};
  padding: 0 0 0 1em;
`;

// SimpleSelect is styled for forms (opaque input background, generous
// min-width); strip that down so it reads as part of the filter bar.
const FilterSelect = styled(SimpleSelect)`
  flex-grow: 0;

  > button {
    background: none;
    border: none;
    color: inherit;

    &:hover {
      border: none;
      cursor: pointer;
    }

    /* value row */
    > div {
      min-width: 7em;
      min-height: 0;
      padding: 0.5em 0 0.5em 0.5em;
    }
  }

  ${Bar} {
    display: none;
  }

  ${IconWrapper} {
    padding-left: 0.5em;
    padding-right: 0.7em;
  }

  /* options popup */
  > div:last-child > div {
    background: ${(props) => props.theme.inputBackground};

    > div {
      min-width: 0;
      min-height: 0;
      padding: 0.5em 0.8em;
    }
  }
`;

export interface FilterDropdownOption {
  value: string;
  label: LocalizedString;
}

interface FilterDropdownProps {
  optionKey: string;
  allLabel: LocalizedString;
  options: FilterDropdownOption[];
}

/**
 * A compact query-param-driven filter: renders as a single dropdown
 * instead of a row of segmented buttons. The first option clears the
 * param ("any"); picking a value sets `?optionKey=value` on the tab URL,
 * like FilterOption does.
 */
export const FilterDropdown = ({
  optionKey,
  allLabel,
  options,
}: FilterDropdownProps) => {
  const tab = useTab();
  const dispatch = useAppDispatch();
  const url = useAppSelector((rs) => ambientTab(rs, { tab }).location?.url);
  const value = useAppSelector(
    (rs) => ambientTab(rs, { tab }).location?.query[optionKey]
  );
  const active = !!value;

  const allOptions: BaseOptionType[] = [
    { value: "", label: allLabel },
    ...options,
  ];
  const current =
    allOptions.find((o) => o.value === (value || "")) || allOptions[0];

  const onChange = (option: BaseOptionType) => {
    if (!url) {
      // tab hasn't derived a location yet, nothing to evolve
      return;
    }
    dispatchTabEvolve(
      { tab, dispatch },
      {
        replace: true,
        url: urlWithParams(url, { [optionKey]: option.value || undefined }),
      }
    );
  };

  return (
    <FilterDropdownDiv className={classNames({ active })}>
      <FilterOptionIcon
        className={classNames({ inactive: !active })}
        icon={active ? "checkbox-checked" : "filter"}
      />
      <FilterSelect options={allOptions} value={current} onChange={onChange} />
    </FilterDropdownDiv>
  );
};
