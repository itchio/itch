import classNames from "classnames";
import React, { useEffect, useRef } from "react";
import styles from "./Tabs.module.css";

interface TabListProps {
  /** shared with the matching TabPanel, ties the tabs to it for screen readers */
  id: string;
  labels: React.ReactNode[];
  selectedIndex: number;
  onSelect: (index: number) => void;
}

export const TabList = ({
  id,
  labels,
  selectedIndex,
  onSelect,
}: TabListProps) => {
  const list = useRef<HTMLDivElement>(null);
  const focusPending = useRef(false);

  // in an effect so it runs after the new panel mounts, which may contain
  // an autoFocus element that would otherwise take focus from the tabs
  useEffect(() => {
    if (focusPending.current) {
      focusPending.current = false;
      list.current?.querySelector<HTMLElement>("[aria-selected=true]")?.focus();
    }
  }, [selectedIndex]);

  const onKeyDown = (ev: React.KeyboardEvent) => {
    if (ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey) {
      return;
    }
    const last = labels.length - 1;
    let next: number;
    if (ev.key === "ArrowRight" || ev.key === "ArrowDown") {
      next = selectedIndex >= last ? 0 : selectedIndex + 1;
    } else if (ev.key === "ArrowLeft" || ev.key === "ArrowUp") {
      next = selectedIndex <= 0 ? last : selectedIndex - 1;
    } else if (ev.key === "Home") {
      next = 0;
    } else if (ev.key === "End") {
      next = last;
    } else {
      return;
    }
    ev.preventDefault();
    if (next !== selectedIndex) {
      focusPending.current = true;
      onSelect(next);
    }
  };

  return (
    <div
      className={styles.tabList}
      role="tablist"
      ref={list}
      onKeyDown={onKeyDown}
    >
      {labels.map((label, index) => {
        const selected = index === selectedIndex;
        return (
          <button
            key={index}
            type="button"
            role="tab"
            id={`${id}-tab-${index}`}
            aria-selected={selected}
            aria-controls={`${id}-panel`}
            tabIndex={selected ? 0 : -1}
            className={classNames(styles.tab, selected && styles.selected)}
            onClick={() => onSelect(index)}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
};

interface TabPanelProps {
  id: string;
  selectedIndex: number;
  className?: string;
  children?: React.ReactNode;
}

/** Holds the selected tab's content. The caller renders only that content. */
export const TabPanel = ({
  id,
  selectedIndex,
  className,
  children,
}: TabPanelProps) => {
  return (
    <div
      role="tabpanel"
      id={`${id}-panel`}
      aria-labelledby={`${id}-tab-${selectedIndex}`}
      className={className}
    >
      {children}
    </div>
  );
};
