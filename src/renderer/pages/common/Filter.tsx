import classNames from "classnames";
import { LocalizedString } from "common/types";
import { ambientTab } from "common/util/navigation";
import { urlWithParams } from "renderer/helpers/tab-utils";
import { useAppSelector } from "renderer/hooks/redux";
import { useTab } from "renderer/hooks/useTab";
import {
  FilterOptionIcon,
  FilterOptionLink,
} from "renderer/pages/common/SortsAndFilters";
import { T } from "renderer/t";

interface FilterOptionProps {
  optionKey: string;
  optionValue: string;
  label: LocalizedString;
}

export const FilterOption = ({
  optionKey,
  optionValue,
  label,
}: FilterOptionProps) => {
  const tab = useTab();
  const url = useAppSelector((rs) => ambientTab(rs, { tab }).location?.url);
  const active = useAppSelector(
    (rs) => ambientTab(rs, { tab }).location?.query[optionKey] === optionValue
  );

  if (!url) {
    // tab hasn't derived a location yet, nothing to link to
    return null;
  }
  const href = urlWithParams(url, {
    [optionKey]: active ? undefined : optionValue,
  });
  const baseClass = `filter--${optionKey}-${optionValue}--${
    active ? "disable" : "enable"
  }`;
  return (
    <FilterOptionLink
      target="_replace"
      href={href}
      className={classNames(baseClass, { active })}
    >
      <FilterOptionIcon
        className={classNames({ inactive: !active })}
        icon={active ? "checkbox-checked" : "filter"}
      />

      {T(label)}
    </FilterOptionLink>
  );
};
