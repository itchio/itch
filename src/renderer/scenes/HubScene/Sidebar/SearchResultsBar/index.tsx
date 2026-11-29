import classNames from "classnames";
import { actions } from "common/actions";
import { ambientWind, urlForSearch } from "common/util/navigation";
import React, { useEffect, useRef } from "react";
import { useAppDispatch } from "renderer/hooks/redux";
import SearchResult, {
  LocalSearchSection,
  SetSearchHighlightFunc,
} from "renderer/scenes/HubScene/Sidebar/SearchResultsBar/SearchResult";
import styled, * as styles from "renderer/styles";
import { T } from "renderer/t";

const ResultsContainer = styled.div`
  background: ${(props) => props.theme.sidebarBackground};
  z-index: 40;

  position: absolute;
  box-shadow: 0 0 30px ${(props) => props.theme.sidebarBackground};
  border-radius: 0 0 0 2px;

  display: flex;
  flex-direction: column;

  width: 500px;
  max-height: 400px;

  left: -10px;
  top: 0;
  border: 1px solid rgba(255, 255, 255, 0.1);
`;

const ResultList = styled.div`
  display: flex;
  flex-direction: column;
  overflow-x: hidden;
  overflow-y: auto;

  /* this scrolls, so we want it to have its own layer */
  will-change: transform;

  flex-grow: 1;

  font-size: ${(props) => props.theme.fontSizes.baseText};
`;

const SectionLabel = styled.div`
  color: ${(props) => props.theme.secondaryText};
  font-size: ${(props) => props.theme.fontSizes.small};
  font-weight: bold;
  letter-spacing: 0.1em;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  padding: 12px 12px 6px;
  text-transform: uppercase;

  /* the first label sits right under the "Search itch.io" row's own
     border, so don't double up */
  &:first-of-type {
    border-top: none;
    padding-top: 10px;
  }
`;

const LocalEmptyState = styled.div`
  color: ${(props) => props.theme.secondaryText};
  font-size: ${(props) => props.theme.fontSizes.smaller};
  padding: 6px 12px 10px;
`;

const SearchOnItchio = styled.button`
  align-items: center;
  background: transparent;
  border: 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  color: inherit;
  display: flex;
  flex-shrink: 0;
  font: inherit;
  padding: 10px 12px;
  text-align: left;
  width: 100%;
  cursor: pointer;

  &.chosen,
  &:hover {
    background-color: ${(props) => props.theme.sidebarEntryFocusedBackground};
  }

  &:focus {
    outline: none;
  }

  .icon {
    color: ${(props) => props.theme.secondaryText};
    font-size: ${(props) => props.theme.fontSizes.smaller};
    margin-left: 8px;
  }

  .query {
    ${styles.singleLine};
  }
`;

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
    <ResultsContainer className={classNames("results-container", { open })}>
      <ResultList ref={resultList}>
        <SearchOnItchio
          className={classNames({ chosen: highlight === 0 })}
          onClick={onSearchOnItchio}
          // keep the search input focused until the click handler runs
          onMouseDown={(ev) => ev.preventDefault()}
          onMouseMove={() => setSearchHighlight(0)}
        >
          <span className="query">{T(["search.on_itchio", { query }])}</span>
          <span className="icon icon-arrow-right" />
        </SearchOnItchio>
        {loading ? (
          <LocalEmptyState>{T(["sidebar.loading"])}</LocalEmptyState>
        ) : sections.length === 0 ? (
          <LocalEmptyState>
            {T(["search.empty.no_local_results"])}
          </LocalEmptyState>
        ) : (
          sections.map((section) => (
            <React.Fragment key={section.labelKey}>
              <SectionLabel>{T([section.labelKey])}</SectionLabel>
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
      </ResultList>
    </ResultsContainer>
  );
};

export default SearchResultsBar;
