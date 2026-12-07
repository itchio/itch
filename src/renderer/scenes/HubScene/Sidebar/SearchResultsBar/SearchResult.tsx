import classNames from "classnames";
import { actions } from "common/actions";
import { LocalizedString } from "common/types";
import { ambientWind } from "common/util/navigation";
import React, { useEffect, useRef } from "react";
import Cover from "renderer/basics/Cover";
import { whenClickNavigates } from "renderer/helpers/whenClickNavigates";
import { useAppDispatch } from "renderer/hooks/redux";
import { T } from "renderer/t";
import shared from "renderer/shared.module.css";
import styles from "./SearchResult.module.css";

export type LocalSearchResultKind = "game" | "bundle" | "collection";

export interface LocalSearchResult {
  kind: LocalSearchResultKind;
  id: number;
  title: string;
  coverUrl?: string;
  stillCoverUrl?: string;
  subtitle?: LocalizedString;
  url: string;
}

export interface LocalSearchSection {
  labelKey: string;
  results: LocalSearchResult[];
}

const iconForKind: Record<LocalSearchResultKind, string> = {
  game: "gamepad",
  bundle: "grid",
  collection: "video_collection",
};

export type SetSearchHighlightFunc = (index: number) => void;

interface Props {
  result: LocalSearchResult;
  chosen: boolean;
  index: number;
  setSearchHighlight: SetSearchHighlightFunc;
}

const SearchResult = ({ result, chosen, index, setSearchHighlight }: Props) => {
  const dispatch = useAppDispatch();
  const div = useRef<HTMLDivElement>(null);

  // keeps the keyboard selection in view
  useEffect(() => {
    if (chosen) {
      div.current?.scrollIntoView({ block: "nearest" });
    }
  }, [chosen]);

  const onClick = (ev: React.MouseEvent<any>) => {
    whenClickNavigates(ev, ({ background }) => {
      if (background) {
        ev.preventDefault();
      }

      dispatch(
        actions.navigate({
          wind: ambientWind(),
          url: result.url,
          background,
        })
      );
      dispatch(actions.closeSearch({}));
    });
  };

  return (
    <div
      ref={div}
      className={classNames(
        "search-result",
        styles.result,
        chosen && styles.chosen
      )}
      data-result-kind={result.kind}
      data-result-id={result.id}
      onMouseDown={onClick}
      onMouseMove={() => setSearchHighlight(index)}
    >
      <div className={styles.text}>
        <div className={shared.singleLine}>{result.title}</div>
        {result.subtitle ? (
          <div className={classNames(shared.singleLine, styles.subtitle)}>
            {T(result.subtitle)}
          </div>
        ) : null}
      </div>
      <div className={styles.coverContainer}>
        {result.coverUrl ? (
          <Cover
            hover={false}
            showGifMarker={false}
            className={styles.cover}
            gameId={result.kind === "game" ? result.id : 0}
            coverUrl={result.coverUrl}
            stillCoverUrl={result.stillCoverUrl}
          />
        ) : (
          <div
            className={classNames(
              `icon icon-${iconForKind[result.kind]}`,
              styles.placeholder
            )}
          />
        )}
      </div>
    </div>
  );
};

export default React.memo(SearchResult);
