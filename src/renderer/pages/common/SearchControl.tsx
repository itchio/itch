import { LocalizedString } from "common/types";
import { ambientTab } from "common/util/navigation";
import { debounce } from "common/util/rate-limit";
import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
import { useIntl } from "react-intl";
import { dispatchTabEvolve, urlWithParams } from "renderer/helpers/tab-utils";
import { useAppDispatch, useAppSelector } from "renderer/hooks/redux";
import { useTab } from "renderer/hooks/useTab";
import FilterInput from "renderer/pages/common/FilterInput";
import { TString } from "renderer/t";

interface Props {
  placeholder?: LocalizedString;
}

const SearchControl = ({ placeholder }: Props) => {
  const tab = useTab();
  const dispatch = useAppDispatch();
  const intl = useIntl();
  const url = useAppSelector((rs) => ambientTab(rs, { tab }).location?.url);
  const search =
    useAppSelector((rs) => ambientTab(rs, { tab }).location?.query.search) ??
    "";

  const [value, setValue] = useState(search);

  // values we wrote whose location update hasn't come back yet, oldest first
  const inFlight = useRef<string[]>([]);

  // the debounced write runs later, it has to see the location of that time.
  // layout effects here so a timer can never run between a commit and the
  // ref update or the cancel, same timing the class lifecycle methods had
  const latest = useRef({ tab, dispatch, url, search });
  useLayoutEffect(() => {
    latest.current = { tab, dispatch, url, search };
  });

  const setSearch = useMemo(
    () =>
      debounce((newSearch: string) => {
        const { tab, dispatch, url, search } = latest.current;
        if (!url) {
          // tab hasn't derived a location yet, nothing to evolve
          return;
        }
        if (newSearch !== search) {
          inFlight.current.push(newSearch);
        }
        dispatchTabEvolve(
          { tab, dispatch },
          { replace: true, url: urlWithParams(url, { search: newSearch }) }
        );
      }, 250),
    []
  );

  useLayoutEffect(() => () => setSearch.cancel(), [setSearch]);

  useLayoutEffect(() => {
    // our own write coming back: the input may already be ahead of it, so
    // it must not be reset to this older value
    const echoed = inFlight.current.indexOf(search);
    if (echoed >= 0) {
      inFlight.current.splice(0, echoed + 1);
      return;
    }
    // the page can change the search from outside (clicking a channel on
    // the builds page does this), cancel any pending debounced write so it
    // doesn't overwrite the new value
    inFlight.current = [];
    if (search !== value) {
      setSearch.cancel();
      setValue(search);
    }
  }, [search]);

  return (
    <FilterInput
      value={value}
      placeholder={TString(intl, placeholder ?? ["grid.criterion.filter"])}
      onChange={(e) => {
        const newValue = e.currentTarget.value;
        setValue(newValue);
        setSearch(newValue);
      }}
    />
  );
};

export default SearchControl;
