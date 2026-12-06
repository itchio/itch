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
import { T, _ } from "renderer/t";
import styles from "renderer/pages/UploadPage/Filters.module.css";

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
    <FilterGroup className={styles.group}>
      {FILTERS.map((f) => {
        const active = status === f.value;
        return (
          <FilterOptionButton
            key={f.value}
            active={active}
            onClick={() => setStatus(f.value)}
          >
            <FilterOptionIcon
              inactive={!active}
              icon={active ? "checkbox-checked" : "filter"}
            />
            <span>
              {T(_(f.labelKey))}
              {totals ? (
                <span className={styles.count}>{totals[f.totalKey]}</span>
              ) : null}
            </span>
          </FilterOptionButton>
        );
      })}
    </FilterGroup>
  );
};

export default Filters;
