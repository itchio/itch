import classNames from "classnames";
import { actions } from "common/actions";
import * as messages from "common/butlerd/messages";
import {
  urlForBundle,
  urlForCollection,
  urlForGame,
  urlForSearch,
} from "common/util/navigation";
import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
import Floater from "renderer/basics/Floater";
import { rcall } from "renderer/butlerd/rcall";
import { doAsync } from "renderer/helpers/doAsync";
import { useAppDispatch } from "renderer/hooks/redux";
import { useProfile } from "renderer/hooks/useProfile";
import { useWatcher } from "renderer/hooks/useWatcher";
import SearchResultsBar from "renderer/scenes/HubScene/Sidebar/SearchResultsBar";
import { LocalSearchSection } from "renderer/scenes/HubScene/Sidebar/SearchResultsBar/SearchResult";
import styled, * as styles from "renderer/styles";
import { TString } from "renderer/t";
import { debounce } from "common/util/rate-limit";
import { useIntl } from "react-intl";

const SearchContainerContainer = styled.section`
  .relative-wrapper {
    position: relative;
    height: 0;
  }
`;

const SearchContainer = styled.div`
  position: relative;
  padding: 0px 8px;
  margin: 16px 10px;
  font-size: 14px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(0, 0, 0, 0.3);

  transition: border-color 0.4s;
  &.open {
    border-color: rgba(255, 255, 255, 0.4);
  }

  input[type="search"] {
    ${styles.searchInput} // mixin!
    width: 100%;
    margin-left: 4px;
    height: 32px;
    font-size: inherit;

    &:focus {
      outline: none;
    }
  }

  .search-icon {
    ${styles.searchIcon};
    font-size: inherit;
  }

  .search-icon-loading {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100%;
    transition: opacity 0.2s;
    left: 8px;

    &.enter-pending {
      opacity: 0.5;
    }
  }
`;

const Search = () => {
  const dispatch = useAppDispatch();
  const intl = useIntl();
  const profile = useProfile();

  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const [sections, setSections] = useState<LocalSearchSection[]>([]);
  const [query, setQuery] = useState("");
  const [enterPending, setEnterPending] = useState(false);

  const input = useRef<HTMLInputElement>(null);

  // a search answers later, it has to see what the input says by then
  const latest = useRef<{
    query: string | null;
    enterPending: boolean;
    open: boolean;
    profileId: number;
  }>({ query, enterPending, open, profileId: profile.id });
  useLayoutEffect(() => {
    latest.current = { query, enterPending, open, profileId: profile.id };
  });

  const setOpened = (open: boolean) => {
    setOpen(open);
    dispatch(actions.searchVisibilityChanged({ open }));
  };

  const close = () => {
    input.current?.blur();
    setOpened(false);
  };

  const openItchioSearch = (query: string) => {
    if (query.trim() === "") {
      return;
    }
    close();
    dispatch(actions.navigate({ wind: "root", url: urlForSearch(query) }));
  };

  const trigger = useMemo(
    () =>
      debounce((query: string) => {
        if (!input.current || query !== input.current.value) {
          return;
        }

        if (query == "") {
          setSections([]);
          setLoading(false);
          return;
        }

        doAsync(async () => {
          setLoading(true);
          try {
            const res = await rcall(messages.SearchLocal, {
              profileId: latest.current.profileId,
              query,
            });
            if (query === latest.current.query) {
              setSections(buildSections(res, query));
            }
          } catch {
            if (query === latest.current.query) {
              setSections([]);
            }
          } finally {
            if (query === latest.current.query) {
              setLoading(false);
              setHighlight(0);
              if (latest.current.enterPending) {
                setEnterPending(false);
                if (latest.current.open) {
                  openItchioSearch(query);
                }
              }
            }
          }
        });
      }, 100),
    []
  );

  useLayoutEffect(
    () => () => {
      trigger.cancel();
      // a search already sent to butler can still answer, it matches no query
      latest.current = { ...latest.current, query: null };
    },
    [trigger]
  );

  useWatcher((watcher) => {
    watcher.on(actions.focusSearch, async () => {
      input.current?.focus();
      input.current?.select();
      setOpened(true);
    });

    watcher.on(actions.commandBack, async () => close());
    watcher.on(actions.closeSearch, async () => close());
  });

  const results = sections.flatMap((section) => section.results);

  const moveHighlight = (offset: number) => {
    // the "search itch.io" row counts as a result when there's a query
    const numResults = results.length + (query ? 1 : 0);
    setHighlight((highlight) =>
      Math.max(0, Math.min(highlight + offset, numResults - 1))
    );
  };

  const openHighlightedResult = () => {
    const result = results[highlight - 1];
    if (!result) {
      openItchioSearch(query);
      return;
    }

    close();
    dispatch(actions.navigate({ wind: "root", url: result.url }));
  };

  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.currentTarget.value;
    setQuery(query);
    setLoading(query !== "");
    setHighlight(0);
    setEnterPending(false);
    trigger(query);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const { key } = e;

    if (key === "Escape") {
      // default behavior is to clear - don't
    } else if (key === "ArrowDown") {
      moveHighlight(1);
      // default behavior is to jump to end of input - don't
    } else if (key === "ArrowUp") {
      moveHighlight(-1);
      // default behavior is to jump to start of input - don't
    } else if (key === "Enter") {
      if (loading) {
        setEnterPending(true);
      } else {
        openHighlightedResult();
      }
    } else {
      return;
    }

    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <SearchContainerContainer>
      <SearchContainer className={classNames({ open })}>
        <input
          id="search"
          ref={input}
          type="search"
          placeholder={TString(intl, ["search.placeholder"]) + "..."}
          onKeyDown={onKeyDown}
          onChange={onChange}
          onBlur={() => setOpened(false)}
          onFocus={() => setOpened(true)}
        />
        {loading ? (
          <div
            className={classNames("search-icon search-icon-loading", {
              "enter-pending": enterPending,
            })}
          >
            <Floater tiny />
          </div>
        ) : (
          <span className="icon icon-search search-icon" />
        )}
        <div className="relative-wrapper">
          <SearchResultsBar
            sections={sections}
            loading={loading}
            open={open}
            query={query}
            highlight={highlight}
            setSearchHighlight={setHighlight}
          />
        </div>
      </SearchContainer>
    </SearchContainerContainer>
  );
};

function buildSections(
  res: messages.SearchLocalResult,
  query: string
): LocalSearchSection[] {
  const sections: LocalSearchSection[] = [];

  if (res.games && res.games.length > 0) {
    sections.push({
      labelKey: "search.results.games",
      results: res.games.map((game) => ({
        kind: "game" as const,
        id: game.id,
        title: game.title,
        coverUrl: game.coverUrl,
        stillCoverUrl: game.stillCoverUrl,
        subtitle:
          game.shortText && game.shortText !== "" ? game.shortText : undefined,
        url: urlForGame(game.id),
      })),
    });
  }

  if (res.bundles && res.bundles.length > 0) {
    sections.push({
      labelKey: "search.results.bundles",
      results: res.bundles.map((bundle) => ({
        kind: "bundle" as const,
        id: bundle.id,
        title: bundle.title,
        coverUrl: bundle.coverUrl,
        subtitle: ["bundle.item_count", { itemCount: bundle.gamesCount }],
        url: urlForBundle(bundle.id),
      })),
    });
  }

  if (res.collections && res.collections.length > 0) {
    sections.push({
      labelKey: "search.results.collections",
      results: res.collections.map((collection) => ({
        kind: "collection" as const,
        id: collection.id,
        title: collection.title,
        subtitle: [
          "collection.item_count",
          { itemCount: collection.gamesCount },
        ],
        url: urlForCollection(collection.id),
      })),
    });
  }

  // order sections by their best match, mirroring butler's per-list
  // ranking: match tier (exact, prefix, substring), then title length.
  // Each list arrives pre-ranked, so its first result is its best. Ties
  // keep the games/bundles/collections order (sort is stable).
  const q = query.toLowerCase();
  const score = (section: LocalSearchSection): number => {
    const title = section.results[0].title;
    const t = title.toLowerCase();
    const tier = t === q ? 0 : t.startsWith(q) ? 1 : 2;
    return tier * 1000 + Math.min(title.length, 999);
  };
  return sections.sort((a, b) => score(a) - score(b));
}

export default Search;
