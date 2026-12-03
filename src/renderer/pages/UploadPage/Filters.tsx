import classNames from "classnames";
import { ambientTab } from "common/util/navigation";
import React from "react";
import { dispatchTabEvolve, urlWithParams } from "renderer/helpers/tab-utils";
import { useAppDispatch, useAppSelector } from "renderer/hooks/redux";
import { useTab } from "renderer/hooks/useTab";
import {
  FilterGroup,
  FilterOptionButton,
  FilterOptionIcon,
} from "renderer/pages/common/SortsAndFilters";
import styled from "renderer/styles";
import { T, _ } from "renderer/t";

// match the height of the push new build button next to it
const ToolbarFilterGroup = styled(FilterGroup)`
  margin: 0;

  > * {
    min-height: 38px;
    box-sizing: border-box;
  }
`;

// goes inside the label span so it sits on the same baseline as the text
const Count = styled.span`
  margin-left: 0.5em;
  font-size: 85%;
  opacity: 0.6;
`;

export type StatusFilter = "" | "live" | "processing" | "failed";

const FILTERS: {
  value: StatusFilter;
  labelKey: string;
  totalKey: keyof Totals;
}[] = [
  { value: "", labelKey: "upload.filter.all", totalKey: "all" },
  { value: "live", labelKey: "upload.filter.live", totalKey: "live" },
  {
    value: "processing",
    labelKey: "upload.filter.processing",
    totalKey: "processing",
  },
  { value: "failed", labelKey: "upload.filter.failed", totalKey: "failed" },
];

interface Totals {
  all: number;
  live: number;
  processing: number;
  failed: number;
}

interface Props {
  totals?: Totals;
}

const Filters = ({ totals }: Props) => {
  const tab = useTab();
  const dispatch = useAppDispatch();
  const url = useAppSelector((rs) => ambientTab(rs, { tab }).location?.url);
  const status = useAppSelector((rs): StatusFilter => {
    const s = ambientTab(rs, { tab }).location?.query.status;
    if (s === "live" || s === "processing" || s === "failed") return s;
    return "";
  });

  const setStatus = (status: StatusFilter) => {
    if (!url) {
      // tab hasn't derived a location yet, nothing to evolve
      return;
    }
    dispatchTabEvolve(
      { tab, dispatch },
      { url: urlWithParams(url, { status }), replace: true }
    );
  };

  return (
    <ToolbarFilterGroup>
      {FILTERS.map((f) => {
        const active = status === f.value;
        return (
          <FilterOptionButton
            key={f.value}
            className={classNames({ active })}
            onClick={() => setStatus(f.value)}
          >
            <FilterOptionIcon
              className={classNames({ inactive: !active })}
              icon={active ? "checkbox-checked" : "filter"}
            />
            <span>
              {T(_(f.labelKey))}
              {totals ? <Count>{totals[f.totalKey]}</Count> : null}
            </span>
          </FilterOptionButton>
        );
      })}
    </ToolbarFilterGroup>
  );
};

export default Filters;
