import classNames from "classnames";
import { actions } from "common/actions";
import { ambientWind, urlForSearch } from "common/util/navigation";
import React, { useEffect, useRef } from "react";
import { useAppDispatch } from "renderer/hooks/redux";
import SearchResult, {
  LocalSearchSection,
  SetSearchHighlightFunc,
} from "renderer/scenes/HubScene/Sidebar/SearchResultsBar/SearchResult";
import { T } from "renderer/t";
import shared from "renderer/shared.module.css";
import styles from "./SearchResultsBar.module.css";

interface Props {
  open: boolean;
  highlight: number;
  query: string;
  sections: LocalSearchSection[];
  loading: boolean;
  setSearchHighlight: SetSearchHighlightFunc;
}

const SearchResultsBar = ({
  open,
  highlight,
  query,
  sections,
  loading,
  setSearchHighlight,
}: Props) => {
  const dispatch = useAppDispatch();
  const resultList = useRef<HTMLDivElement>(null);

  // new results start from the top
  useEffect(() => {
    if (resultList.current) {
      resultList.current.scrollTop = 0;
    }
  }, [query]);

  if (!open || !query) {
    return null;
  }

  const onSearchOnItchio = () => {
    dispatch(actions.closeSearch({}));
    dispatch(
      actions.navigate({
        wind: ambientWind(),
        url: urlForSearch(query),
      })
    );
  };

  // results are numbered across sections, 0 is the "search itch.io" row
  let index = 0;

  return (
    <div className={classNames("results-container", styles.results)}>
      <div className={styles.list} ref={resultList}>
        <button
          className={classNames(
            shared.resetButton,
            styles.searchOnItchio,
            highlight === 0 && styles.chosen
          )}
          onClick={onSearchOnItchio}
          // keep the search input focused until the click handler runs
          onMouseDown={(ev) => ev.preventDefault()}
          onMouseMove={() => setSearchHighlight(0)}
        >
          <span className={shared.singleLine}>
            {T(["search.on_itchio", { query }])}
          </span>
          <span className={classNames("icon icon-arrow-right", styles.arrow)} />
        </button>
        {loading ? (
          <div className={styles.emptyState}>{T(["sidebar.loading"])}</div>
        ) : sections.length === 0 ? (
          <div className={styles.emptyState}>
            {T(["search.empty.no_local_results"])}
          </div>
        ) : (
          sections.map((section) => (
            <React.Fragment key={section.labelKey}>
              <div className={styles.sectionLabel}>{T([section.labelKey])}</div>
              {section.results.map((result) => {
                index++;
                return (
                  <SearchResult
                    key={`${result.kind}-${result.id}`}
                    result={result}
                    index={index}
                    chosen={index === highlight}
                    setSearchHighlight={setSearchHighlight}
                  />
                );
              })}
            </React.Fragment>
          ))
        )}
      </div>
    </div>
  );
};

export default SearchResultsBar;
