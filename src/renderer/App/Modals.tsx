import classNames from "classnames";
import { actions } from "common/actions";
import { specToButton } from "common/helpers/spec-to-button";
import modals from "renderer/modals";
import { Action, Modal, ModalButton, ModalButtonSpec } from "common/types";
import { ambientWind, ambientWindState } from "common/util/navigation";
import React, { useCallback, useLayoutEffect, useRef, useState } from "react";
import HintTooltip from "renderer/App/HintTooltip";
import ModalBoundary from "renderer/App/ModalBoundary";
import Button from "renderer/basics/Button";
import { HoverCover } from "renderer/basics/Cover";
import Filler from "renderer/basics/Filler";
import Icon from "renderer/basics/Icon";
import IconButton from "renderer/basics/IconButton";
import RowButton, {
  BigButtonContent,
  BigButtonRow,
  Tag,
} from "renderer/basics/RowButton";
import TimeAgo from "renderer/basics/TimeAgo";
import { useAppDispatch, useAppSelector } from "renderer/hooks/redux";
import { modalWidgets } from "renderer/modal-widgets";
import { T } from "renderer/t";
import { isSecretClick } from "common/helpers/secret-click";
import styles from "./Modals.module.css";

type WidgetPayload = typeof actions.modalResponse.payload;

const noModals: Modal[] = [];

const focusable =
  "button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex='-1'])";
type OnButton = (button: ModalButton) => void;

interface ButtonsProps {
  buttons: ModalButtonSpec[];
  onButton: OnButton;
}

const isPrimary = (button: ModalButton) => button.className !== "secondary";

/**
 * The button a modal opens with focus on, so Enter presses it: the only
 * primary one. Modals with big buttons, several primary buttons or none
 * don't have one.
 */
function enterButton(modal: Modal): ModalButton | null {
  if (modal.bigButtons && modal.bigButtons.length > 0) {
    return null;
  }
  const primary = (modal.buttons ?? []).map(specToButton).filter(isPrimary);
  return primary.length === 1 ? primary[0] : null;
}

const BigButtons = ({ buttons, onButton }: ButtonsProps) => (
  <div className={styles.bigButtons}>
    {buttons.map((buttonSpec, index) => {
      const button = specToButton(buttonSpec);
      const { label, className = "", icon, id, tags, timeAgo } = button;

      return (
        <RowButton
          id={id}
          className={className}
          key={index}
          icon={icon}
          onClick={() => onButton(button)}
        >
          <BigButtonContent>
            <BigButtonRow>{T(label)}</BigButtonRow>

            {tags || timeAgo ? (
              <BigButtonRow>
                {tags
                  ? tags.map((tag, i) => (
                      <Tag key={i}>
                        {tag.icon ? <Icon icon={tag.icon} /> : null}
                        {tag.label ? T(tag.label) : null}
                      </Tag>
                    ))
                  : null}
                {timeAgo ? (
                  <Tag>
                    <TimeAgo date={timeAgo.date} />
                  </Tag>
                ) : null}
              </BigButtonRow>
            ) : null}
          </BigButtonContent>
        </RowButton>
      );
    })}
  </div>
);

const NormalButtons = ({
  buttons,
  onButton,
  enter,
}: ButtonsProps & { enter: ModalButton | null }) => {
  const leftButtons: JSX.Element[] = [];
  const rightButtons: JSX.Element[] = [];

  buttons.forEach((buttonSpec, index) => {
    const button = specToButton(buttonSpec);
    const { label, className = "", icon, id } = button;

    (button.left ? leftButtons : rightButtons).push(
      <Button
        id={id}
        className={button === enter ? "modal-enter" : undefined}
        primary={isPrimary(button)}
        key={index}
        onClick={() => onButton(button)}
        icon={icon}
        label={T(label)}
      />
    );
  });

  return (
    <div className={styles.buttons}>
      {leftButtons}
      <Filler />
      {rightButtons}
    </div>
  );
};

const ModalCover = ({ modal }: { modal: Modal }) => {
  const { coverUrl, stillCoverUrl } = modal;

  if (!(stillCoverUrl || coverUrl)) {
    return null;
  }

  return (
    <div className={styles.coverContainer}>
      <HoverCover
        className={styles.cover}
        coverUrl={coverUrl}
        stillCoverUrl={stillCoverUrl}
      />
    </div>
  );
};

interface ModalContentProps {
  modal: Modal;
  onButton: OnButton;
  updatePayload: (modalId: string | undefined, payload: WidgetPayload) => void;
}

const ModalContent = ({
  modal,
  onButton,
  updatePayload,
}: ModalContentProps) => {
  const dispatch = useAppDispatch();
  const updateOwnPayload = useCallback(
    (payload: WidgetPayload) => updatePayload(modal.id, payload),
    [modal.id, updatePayload]
  );
  const {
    bigButtons = [],
    buttons = [],
    title = "",
    message = "",
    detail,
    widget,
  } = modal;
  const Widget = widget ? modalWidgets[widget] : null;

  const onDebugClick = (e: React.MouseEvent<any>) => {
    if (isSecretClick(e)) {
      dispatch(
        actions.openModal(
          modals.exploreJson.make({
            wind: ambientWind(),
            title: "Modal payload",
            message: "",
            widgetParams: {
              data: modal,
            },
            fullscreen: true,
          })
        )
      );
    }
  };

  return (
    <div className={styles.modal}>
      <div className={styles.header}>
        <span className={styles.title} onClick={onDebugClick}>
          {T(title)}
        </span>
        <Filler />
        {modal.unclosable ? null : (
          <IconButton
            className="modal-close"
            icon="cross"
            onClick={() =>
              dispatch(
                actions.closeModal({ wind: ambientWind(), id: modal.id })
              )
            }
          />
        )}
      </div>

      {message !== "" ? (
        <div className={styles.body}>
          <div className={styles.message}>
            <div>{T(message)}</div>
            {detail && <div className={styles.detail}>{T(detail)}</div>}
          </div>
        </div>
      ) : null}

      {bigButtons.length > 0 ? (
        <div className={styles.bigWrapper}>
          <ModalCover modal={modal} />
          <BigButtons buttons={bigButtons} onButton={onButton} />
        </div>
      ) : null}

      {Widget ? (
        <Widget modal={modal} updatePayload={updateOwnPayload} />
      ) : null}

      {buttons.length > 0 ? (
        <NormalButtons
          buttons={buttons}
          onButton={onButton}
          enter={enterButton(modal)}
        />
      ) : null}
    </div>
  );
};

const Modals = () => {
  const dispatch = useAppDispatch();
  // the whole stack stays mounted so a modal keeps its state while another
  // one is open on top of it. Only the first, the one on top, is shown
  const modals = useAppSelector(
    (rs) => ambientWindState(rs)?.modals ?? noModals
  );
  const modal: Modal | undefined = modals[0];
  // what each widget wants sent back when a "widgetResponse" button is
  // used, by modal id. Only read on click, and widgets set it while they
  // render, so it's a ref
  const widgetPayloads = useRef(new Map<string | undefined, WidgetPayload>());
  const updatePayload = useCallback(
    (modalId: string | undefined, payload: WidgetPayload) => {
      widgetPayloads.current.set(modalId, payload);
    },
    []
  );
  useLayoutEffect(() => {
    for (const id of widgetPayloads.current.keys()) {
      if (!modals.some((m) => m.id === id)) {
        widgetPayloads.current.delete(id);
      }
    }
  }, [modals]);
  const dialog = useRef<HTMLDialogElement>(null);

  const onButton: OnButton = (button) => {
    const action =
      button.action === "widgetResponse"
        ? actions.modalResponse(widgetPayloads.current.get(modal?.id) ?? null)
        : (button.action as Action<any>);
    // by id: main may already have a newer modal on top that hasn't
    // rendered here yet
    dispatch(
      actions.closeModal({ wind: ambientWind(), id: modal?.id, action })
    );
  };

  // for the listeners below, which are set up once
  const latest = useRef({ modal });
  useLayoutEffect(() => {
    latest.current = { modal };
  });

  // keeps the native dialog in step with the store
  const [mounted, setMounted] = useState(false);
  const shownId = useRef<string>();
  // the last focused element of each modal, so focus can go back there
  // when the modal on top of it closes
  const lastFocus = useRef(new Map<string | undefined, HTMLElement>());
  useLayoutEffect(() => {
    const el = dialog.current;
    if (!el) {
      return;
    }
    for (const id of lastFocus.current.keys()) {
      if (!modals.some((m) => m.id === id)) {
        lastFocus.current.delete(id);
      }
    }

    // read before showModal, which focuses the first control and so
    // counts as this modal's last focus
    const before = lastFocus.current.get(modal?.id);
    // keeps Escape from closing it, where the browser supports that
    (el as any).closedBy = modal?.unclosable ? "none" : "closerequest";
    if (modal && !el.open) {
      el.showModal();
    } else if (!modal && el.open) {
      el.close();
    }
    if (mounted !== !!modal) {
      // the contents mount in a second pass, once the dialog is open:
      // an autoFocus inside a closed dialog does nothing
      setMounted(!!modal);
      return;
    }
    const topChanged = shownId.current !== modal?.id;
    shownId.current = modal?.id;
    if (!modal || !topChanged) {
      return;
    }

    if (before?.isConnected && !before.closest(".modal-close")) {
      before.focus();
      if (document.activeElement === before) {
        return;
      }
    }
    // showModal focuses the first control, which is the close button.
    // Prefer the button Enter would press, unless a widget took focus
    const shown = el.querySelector(":scope > [data-modal-id]:not([hidden])");
    const active = document.activeElement;
    if (!shown?.contains(active) || active?.closest(".modal-close")) {
      const target =
        shown?.querySelector<HTMLElement>(".modal-enter:not(:disabled)") ??
        shown?.querySelector<HTMLElement>(focusable);
      (target ?? el).focus();
    }
  });

  useLayoutEffect(() => {
    const el = dialog.current;
    if (!el) {
      return;
    }

    // escape
    const onCancel = (e: Event) => {
      if (latest.current.modal?.unclosable) {
        e.preventDefault();
      }
    };

    const onClose = () => {
      // the close event is fired from a queued task, so by the time it runs a
      // new modal may already have re-opened the dialog (closeModal with a
      // follow-up action that opens another modal) - that close is stale and
      // must not close the new modal
      if (el.open) {
        return;
      }
      const { modal } = latest.current;
      if (!modal) {
        return;
      }
      if (modal.unclosable) {
        // without closedBy the browser closes on a second Escape even
        // when the first cancel was refused
        el.showModal();
        return;
      }
      dispatch(actions.closeModal({ wind: ambientWind(), id: modal.id }));
    };

    const onFocusIn = (e: FocusEvent) => {
      const target = e.target as HTMLElement;
      const content = target.closest<HTMLElement>("[data-modal-id]");
      if (content) {
        lastFocus.current.set(content.dataset.modalId, target);
      }
    };

    // A held Enter only counts for the modal it was first pressed on. The
    // next one opens with focus on a button or list that Enter activates,
    // so its repeats are dropped before anything sees them
    let enterPressedOn: string | undefined;
    const onKeyDownCapture = (e: KeyboardEvent) => {
      if (e.key !== "Enter") {
        return;
      }
      const top = latest.current.modal?.id;
      if (!e.repeat) {
        enterPressedOn = top;
      } else if (top !== enterPressedOn) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    el.addEventListener("cancel", onCancel);
    el.addEventListener("close", onClose);
    el.addEventListener("focusin", onFocusIn);
    document.addEventListener("keydown", onKeyDownCapture, true);
    return () => {
      el.removeEventListener("cancel", onCancel);
      el.removeEventListener("close", onClose);
      el.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("keydown", onKeyDownCapture, true);
    };
  }, []);

  return (
    <dialog ref={dialog} className={styles.dialog}>
      {(mounted ? modals : noModals).map((m, index) => (
        // keyed so a modal never starts with another one's widget state
        // or scroll position, even when both use the same widget
        <div
          key={m.id}
          data-modal-id={m.id}
          hidden={index > 0}
          className={classNames(
            styles.content,
            m.fullscreen && styles.fullscreen
          )}
        >
          <ModalBoundary modal={m}>
            <ModalContent
              modal={m}
              onButton={onButton}
              updatePayload={updatePayload}
            />
          </ModalBoundary>
        </div>
      ))}
      {/* the dialog is in the browser's top layer, where Layout's
          tooltip instance can't paint */}
      {mounted && modal && <HintTooltip />}
    </dialog>
  );
};

export default Modals;
