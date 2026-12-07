import classNames from "classnames";
import React, { useEffect, useMemo, useState } from "react";
import Input from "renderer/basics/Input";
import shared from "renderer/shared.module.css";
import styles from "./JsonInspector.module.css";

function isComposite(value: any): boolean {
  const type = Object.prototype.toString.call(value);
  return type === "[object Object]" || type === "[object Array]";
}

function matches(text: string, query: string): boolean {
  return text.toLowerCase().indexOf(query) !== -1;
}

const NOT_FOUND = Symbol("not-found");

// Prune to entries whose key or primitive value contains the query.
// A composite whose own key matches is kept whole.
function filterComposite(data: any, query: string): any {
  const result: any = {};
  let found = false;
  for (const key of Object.keys(data)) {
    const value = data[key];
    if (matches(key, query)) {
      result[key] = value;
      found = true;
    } else if (isComposite(value)) {
      const sub = filterComposite(value, query);
      if (sub !== NOT_FOUND) {
        result[key] = sub;
        found = true;
      }
    } else if (matches(String(value), query)) {
      result[key] = value;
      found = true;
    }
  }
  return found ? result : NOT_FOUND;
}

function valueType(value: any): string {
  if (value === null) {
    return "null";
  }
  return typeof value;
}

const Highlight = ({ text, query }: { text: string; query: string }) => {
  if (!query) {
    return <>{text}</>;
  }
  // matched on the original text: lowercasing can change a string's length
  const re = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
  const parts: React.ReactNode[] = [];
  let i = 0;
  for (const m of Array.from(text.matchAll(re))) {
    if (m.index > i) {
      parts.push(text.slice(i, m.index));
    }
    parts.push(
      <span className={styles.mark} key={m.index}>
        {m[0]}
      </span>
    );
    i = m.index + m[0].length;
  }
  parts.push(text.slice(i));
  return <>{parts}</>;
};

interface LeafProps {
  name: string;
  value: any;
  originalValue: any;
  root?: boolean;
  query: string;
}

const Leaf = ({ name, value, originalValue, root, query }: LeafProps) => {
  const [expanded, setExpanded] = useState(!!root);
  const [showOriginal, setShowOriginal] = useState(false);
  const displayedValue = showOriginal ? originalValue : value;
  const composite = isComposite(displayedValue);
  const pruned = query && isComposite(value) && value !== originalValue;

  // While searching, expand along the pruned tree so results are visible,
  // except where the key itself matched: its subtree is unfiltered and
  // could be huge.
  useEffect(() => {
    if (query) {
      setExpanded(!matches(name, query));
    } else {
      setExpanded(!!root);
    }
  }, [query, name, root]);

  useEffect(() => {
    setShowOriginal(false);
  }, [query, value, originalValue]);

  let title: React.ReactNode;
  if (composite) {
    const count = Object.keys(displayedValue).length;
    title = (
      <span className={styles.helperValue}>
        {Array.isArray(displayedValue) ? "[]" : "{}"} {count}{" "}
        {count === 1 ? "item" : "items"}
      </span>
    );
  } else {
    title = (
      <span className={styles.leafValue} data-type={valueType(displayedValue)}>
        <Highlight text={String(displayedValue)} query={query} />
      </span>
    );
  }

  return (
    <div>
      <div
        onClick={composite ? () => setExpanded(!expanded) : undefined}
        className={classNames(styles.line, composite && styles.composite)}
      >
        {composite ? (
          <span className={styles.arrow}>{expanded ? "▾" : "▸"}</span>
        ) : null}
        <span className={styles.key}>
          <Highlight text={name} query={query} />:
        </span>
        {title}
        {pruned && !showOriginal ? (
          <button
            className={styles.showOriginal}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowOriginal(true);
            }}
          >
            ⥂ expand
          </button>
        ) : null}
      </div>
      {composite && expanded ? (
        <div className={styles.children}>
          {Object.keys(displayedValue).map((key) => (
            <Leaf
              key={key}
              name={key}
              value={displayedValue[key]}
              originalValue={originalValue[key]}
              query={query}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
};

const JsonInspector = ({ data }: { data: any }) => {
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");

  useEffect(() => {
    const id = setTimeout(() => {
      setQuery(input.length >= 2 ? input.toLowerCase() : "");
    }, 150);
    return () => clearTimeout(id);
  }, [input]);

  const shown = useMemo(() => {
    if (!query) {
      return data;
    }
    if (!isComposite(data)) {
      return matches(String(data), query) ? data : NOT_FOUND;
    }
    return filterComposite(data, query);
  }, [data, query]);

  return (
    <div className={styles.inspector}>
      <Input
        className={styles.searchInput}
        type="search"
        placeholder="Search"
        value={input}
        onChange={(e) => setInput(e.currentTarget.value)}
      />
      {shown === NOT_FOUND ? (
        <div className={styles.notFound}>Nothing found</div>
      ) : (
        <Leaf
          name="root"
          value={shown}
          originalValue={data}
          root
          query={query}
        />
      )}
    </div>
  );
};

export default JsonInspector;
