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

interface SortOptionProps {
  sortBy: string;
  label: LocalizedString;
}

export const SortOption = ({ sortBy, label }: SortOptionProps) => {
  const tab = useTab();
  const url = useAppSelector((rs) => ambientTab(rs, { tab }).location?.url);
  const active = useAppSelector(
    (rs) => ambientTab(rs, { tab }).location?.query.sortBy === sortBy
  );
  const reverse = useAppSelector(
    (rs) => ambientTab(rs, { tab }).location?.query.sortDir === "reverse"
  );

  if (!url) {
    // tab hasn't derived a location yet, nothing to link to
    return null;
  }
  let href: string;

  let baseClass = `sortby--${sortBy}`;
  if (!active) {
    baseClass = `${baseClass}--default`;
    href = urlWithParams(url, { sortBy, sortDir: "default" });
  } else {
    if (!reverse) {
      baseClass = `${baseClass}--reverse`;
      href = urlWithParams(url, { sortBy, sortDir: "reverse" });
    } else {
      baseClass = `${baseClass}--disable`;
      href = urlWithParams(url, { sortBy: undefined, sortDir: undefined });
    }
  }

  return (
    <FilterOptionLink
      target="_replace"
      href={href}
      className={classNames(baseClass, { active })}
    >
      <FilterOptionIcon
        className={classNames({ inactive: !active })}
        icon={active && reverse ? "sort-amount-desc" : "sort-amount-asc"}
      />
      {T(label)}
    </FilterOptionLink>
  );
};
