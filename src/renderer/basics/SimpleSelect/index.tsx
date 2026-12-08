import React, { useLayoutEffect, useRef, useState } from "react";
import classNames from "classnames";
import DefaultOptionComponent, {
  OptionComponentProps,
} from "renderer/basics/SimpleSelect/DefaultOptionComponent";
import equal from "react-fast-compare";
import Filler from "renderer/basics/Filler";
import Floater from "renderer/basics/Floater";
import { T } from "renderer/t";
import { LocalizedString } from "common/types";
import shared from "renderer/shared.module.css";
import styles from "renderer/basics/SimpleSelect/SimpleSelect.module.css";

export interface BaseOptionType {
  label: LocalizedString;
  value: any;
  /**
   * non-selectable group header; skipped by keyboard nav, type-ahead,
   * and mouse selection
   */
  isHeader?: boolean;
  /**
   * action option: choosing it invokes this callback instead of committing
   * a value, and the menu stays open (e.g. "show more options")
   */
  onSelect?: () => void;
}

interface OptionWrapperProps extends React.HTMLAttributes<HTMLDivElement> {
  focused: boolean;
  /** changes on every keyboard move, even one that stays on this option */
  keyboardMoves: number;
}

const OptionWrapper = ({
  focused,
  keyboardMoves,
  ...restProps
}: OptionWrapperProps) => {
  const el = useRef<HTMLDivElement>(null);

  // keeps the focused option in view while moving with the keyboard
  useLayoutEffect(() => {
    if (focused) {
      (el.current as any)?.scrollIntoViewIfNeeded();
    }
  }, [focused, keyboardMoves]);

  return <div {...restProps} ref={el} />;
};

const searchClearThreshold = 2000; // 2 seconds
const keyboardFocusTimeout = 250;

// unique DOM ids for aria-controls/aria-activedescendant wiring
let instanceSeed = 0;

type OnChange<OptionType> = (value: OptionType) => void;

interface Props<OptionType> {
  options: OptionType[];
  /** undefined when nothing is selected (yet) */
  value: OptionType | undefined;
  onChange: OnChange<OptionType>;
  isLoading?: boolean;
  OptionComponent?: React.ComponentType<OptionComponentProps<OptionType>>;
  className?: string;
  /** borderless look for sitting inside a filter bar */
  compact?: boolean;
  /** id of the element labelling this select, for screen readers */
  ariaLabelledBy?: string;
}

// options arrays are often rebuilt by parent re-renders, so a stored
// option reference can go stale; match by value, not identity
function indexOfOption<OptionType extends BaseOptionType>(
  options: OptionType[],
  target: OptionType | undefined
): number {
  if (!target) {
    return -1;
  }
  return options.findIndex((x) => x === target || equal(x.value, target.value));
}

// nearest selectable (non-header) option index, scanning dir first,
// then the opposite way; -1 if none
function nearestSelectable(
  options: BaseOptionType[],
  from: number,
  dir: 1 | -1
): number {
  for (let i = from; i >= 0 && i < options.length; i += dir) {
    if (!options[i].isHeader) {
      return i;
    }
  }
  for (let i = from; i >= 0 && i < options.length; i -= dir) {
    if (!options[i].isHeader) {
      return i;
    }
  }
  return -1;
}

const SimpleSelect = <OptionType extends BaseOptionType>({
  options,
  value,
  onChange,
  isLoading,
  OptionComponent = DefaultOptionComponent,
  className,
  compact,
  ariaLabelledBy,
}: Props<OptionType>) => {
  const [idPrefix] = useState(() => `simple-select-${++instanceSeed}`);
  const [open, setOpen] = useState(false);
  /** undefined when there are no options to focus */
  const [focusedValue, setFocusedValue] = useState<OptionType | undefined>(() =>
    options.find((o) => !o.isHeader)
  );

  // type-ahead and focus bookkeeping, nothing here is rendered
  const search = useRef("");
  const lastSearchAt = useRef(Date.now());
  const lastKeyboardFocusAt = useRef(0);
  // a type-ahead started while closed, applied once the options are in the DOM
  const pendingSearch = useRef<string | null>(null);

  const listboxId = `${idPrefix}-listbox`;
  const optionId = (index: number) => `${idPrefix}-option-${index}`;

  const [keyboardMoves, setKeyboardMoves] = useState(0);
  const focusFromKeyboard = (option: OptionType) => {
    setFocusedValue(option);
    setKeyboardMoves((n) => n + 1);
    lastKeyboardFocusAt.current = Date.now();
  };

  // lower-cased display text of an option: plain string labels directly,
  // localized labels via their rendered DOM text (only available when open)
  const optionText = (option: OptionType, index: number): string => {
    if (typeof option.label === "string") {
      return option.label.toLowerCase();
    }
    const el = document.getElementById(optionId(index));
    if (el) {
      return el.textContent.trim().toLowerCase();
    }
    return "";
  };

  const applySearch = (text: string) => {
    search.current = text;
    lastSearchAt.current = Date.now();

    const match = options.find(
      (x, i) => !x.isHeader && !x.onSelect && optionText(x, i).startsWith(text)
    );
    if (match) {
      focusFromKeyboard(match);
    }
  };

  // the option list can change while the menu stays open - e.g. an action
  // option reveals more options and removes itself. if the focused option
  // is gone, keyboard nav and aria-activedescendant would break, so move
  // focus to the first newly-revealed option (falling back to the first
  // selectable one).
  const prevOptions = useRef(options);
  useLayoutEffect(() => {
    const prev = prevOptions.current;
    prevOptions.current = options;
    if (!open || !focusedValue) {
      return;
    }
    if (indexOfOption(options, focusedValue) !== -1) {
      return;
    }
    const prevValues = new Set(prev.map((o) => JSON.stringify(o.value)));
    const fresh = options.find(
      (o) =>
        !o.isHeader && !o.onSelect && !prevValues.has(JSON.stringify(o.value))
    );
    if (fresh) {
      setFocusedValue(fresh);
      return;
    }
    const idx = nearestSelectable(options, 0, 1);
    setFocusedValue(idx >= 0 ? options[idx] : undefined);
  });

  // after the effect above, so a type-ahead match is what ends up focused
  useLayoutEffect(() => {
    if (open && pendingSearch.current !== null) {
      const text = pendingSearch.current;
      pendingSearch.current = null;
      applySearch(text);
    }
  }, [open]);

  const openMenu = () => {
    setOpen(true);
    setFocusedValue(value);
  };

  const closeMenu = () => {
    setOpen(false);
    // a type-ahead doesn't carry over to the next time the menu is used
    search.current = "";
  };

  // run an action option's callback (menu stays open), or select the
  // option and close
  const choose = (option: OptionType | undefined) => {
    if (option?.onSelect) {
      option.onSelect();
      return;
    }
    closeMenu();
    if (option != null) {
      onChange(option);
    }
  };

  const onKeyDown = (ev: React.KeyboardEvent<HTMLElement>) => {
    if (
      ev.key === "ArrowUp" ||
      ev.key === "PageUp" ||
      ev.key === "ArrowDown" ||
      ev.key === "PageDown" ||
      ev.key === "Home" ||
      ev.key === "End"
    ) {
      ev.preventDefault();
      if (!open) {
        openMenu();
        return;
      }

      const current = focusedValue ?? value;
      if (!current) {
        // nothing focused or selected yet: focus the first selectable option
        const idx = nearestSelectable(options, 0, 1);
        if (idx >= 0) {
          focusFromKeyboard(options[idx]);
        }
        return;
      }
      let newIndex = indexOfOption(options, current);
      // which way to look when we land on a group header
      let dir: 1 | -1 = 1;

      if (ev.key === "ArrowUp") {
        newIndex -= 1;
        dir = -1;
      } else if (ev.key === "ArrowDown") {
        newIndex += 1;
      } else if (ev.key === "PageUp") {
        newIndex -= 5;
        dir = -1;
      } else if (ev.key === "PageDown") {
        newIndex += 5;
      } else if (ev.key === "Home") {
        newIndex = 0;
      } else if (ev.key === "End") {
        newIndex = options.length - 1;
        dir = -1;
      }

      if (newIndex < 0) {
        newIndex = 0;
      } else if (newIndex >= options.length) {
        newIndex = options.length - 1;
      }

      newIndex = nearestSelectable(options, newIndex, dir);
      if (newIndex < 0) {
        return;
      }

      focusFromKeyboard(options[newIndex]);
      return;
    }

    if (ev.key === "Enter") {
      // prevent the button's synthesized click, which would immediately
      // toggle the menu right back open (or fire a spurious onChange)
      ev.preventDefault();
      if (open) {
        choose(focusedValue);
      } else {
        openMenu();
      }
      return;
    }

    if (ev.key === "Escape") {
      if (open) {
        ev.preventDefault();
        closeMenu();
      }
      return;
    }

    // printable characters do type-ahead (preventDefault also swallows the
    // space key's native button activation, which would toggle the menu)
    if (ev.key.length === 1 && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
      ev.preventDefault();

      const searchActive =
        search.current !== "" &&
        Date.now() - lastSearchAt.current <= searchClearThreshold;

      // space acts like Enter (open/commit), unless it's continuing a
      // type-ahead search for a label with a space in it
      if (ev.key === " " && !searchActive) {
        if (open) {
          choose(focusedValue);
        } else {
          openMenu();
        }
        return;
      }

      const prefix = searchActive ? search.current : "";
      const text = (prefix + ev.key).toLowerCase();

      if (open) {
        applySearch(text);
      } else {
        // open first so localized option text is in the DOM to match against
        pendingSearch.current = text;
        openMenu();
      }
    }
  };

  // options live outside the trigger button now: without this, mousedown
  // would blur the button and close the menu before the click lands.
  // per-option (not on the listbox) so the scrollbar stays draggable
  const onOptionMouseDown = (ev: React.MouseEvent<HTMLDivElement>) => {
    ev.preventDefault();
  };

  const focusedIndex = indexOfOption(options, focusedValue);
  const selectedIndex = indexOfOption(options, value);

  return (
    <div
      className={classNames(
        styles.simpleSelect,
        className,
        compact && styles.compact
      )}
    >
      <button
        className={styles.button}
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-labelledby={ariaLabelledBy}
        aria-controls={listboxId}
        aria-activedescendant={
          open && focusedIndex >= 0 ? optionId(focusedIndex) : undefined
        }
        onClick={() => (open ? closeMenu() : openMenu())}
        onKeyDown={onKeyDown}
        onBlur={closeMenu}
      >
        <div className={classNames(shared.singleLine, styles.value)}>
          {value ? (
            <OptionComponent option={value} />
          ) : (
            <div className={styles.placeholder}>
              {T(["select.placeholder"])}
            </div>
          )}
          <Filler />
          {isLoading ? (
            <>
              <Floater />
              <div className={styles.floaterSpacer} />
            </>
          ) : null}
          <div className={styles.bar} aria-hidden="true" />
          <div className={styles.iconWrapper} aria-hidden="true">
            {/* not the Icon component: its aria-label would leak the
                icon's internal name into the combobox value */}
            <span className="icon icon-caret-down" />
          </div>
        </div>
      </button>
      <div className={styles.optionsAnchor}>
        {open ? (
          <div className={styles.options} role="listbox" id={listboxId}>
            {options.map((option, i) => {
              if (option.isHeader) {
                return (
                  <div
                    className={styles.groupHeader}
                    key={i}
                    // keeps option ids aligned with indices for aria/type-ahead
                    id={optionId(i)}
                    role="presentation"
                    // don't blur the trigger button (which would close the menu)
                    onMouseDown={onOptionMouseDown}
                  >
                    {T(option.label)}
                  </div>
                );
              }
              const focused = i === focusedIndex;
              const selected = i === selectedIndex;
              return (
                <OptionWrapper
                  key={i}
                  id={optionId(i)}
                  role="option"
                  aria-selected={selected}
                  className={classNames(
                    shared.singleLine,
                    styles.option,
                    focused && styles.focused,
                    selected && styles.selected
                  )}
                  focused={focused}
                  keyboardMoves={keyboardMoves}
                  onMouseDown={onOptionMouseDown}
                  onClick={(ev) => {
                    ev.stopPropagation();
                    choose(option);
                  }}
                  onMouseEnter={() => {
                    // the mouse resting over the list must not steal focus
                    // back right after a keyboard move scrolled it
                    if (
                      Date.now() - lastKeyboardFocusAt.current >=
                      keyboardFocusTimeout
                    ) {
                      setFocusedValue(option);
                    }
                  }}
                >
                  <span
                    aria-hidden="true"
                    className={classNames(
                      styles.checkmark,
                      "icon icon-checkmark"
                    )}
                  />
                  <OptionComponent option={option} />
                </OptionWrapper>
              );
            })}
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default SimpleSelect;
