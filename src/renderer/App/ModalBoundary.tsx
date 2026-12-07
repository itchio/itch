import { actions } from "common/actions";
import { Modal } from "common/types";
import { ambientWind } from "common/util/navigation";
import React, { useEffect, useRef } from "react";
import Button from "renderer/basics/Button";
import Filler from "renderer/basics/Filler";
import { useAppDispatch } from "renderer/hooks/redux";
import modals from "renderer/modals";
import { T, _ } from "renderer/t";
import styles from "./Modals.module.css";

const errorText = (error: any): string => String(error?.stack || error);

interface ModalErrorProps {
  modal: Modal;
  error: any;
}

const ModalError = ({ modal, error }: ModalErrorProps) => {
  const dispatch = useAppDispatch();
  const root = useRef<HTMLDivElement>(null);

  // what had focus is gone with the contents that threw
  useEffect(() => {
    root.current?.querySelector<HTMLElement>(".modal-enter")?.focus();
  }, []);

  // by id, and also when the modal is unclosable: there is no other way out
  const onClose = () => {
    dispatch(actions.closeModal({ wind: ambientWind(), id: modal.id }));
  };

  const onReportIssue = () => {
    dispatch(
      actions.openModal(
        modals.sendFeedback.make({
          wind: ambientWind(),
          title: _("prompt.show_error.generic_message"),
          widgetParams: {
            log: `While rendering the ${
              modal.widget ?? "plain"
            } modal, caught:\n${errorText(error)}`,
          },
        })
      )
    );
  };

  return (
    <div className={styles.modal} ref={root}>
      <div className={styles.header}>
        <span className={styles.title}>
          {T(["prompt.show_error.generic_message"])}
        </span>
      </div>
      <pre className={styles.errorDetails}>{errorText(error)}</pre>
      <div className={styles.buttons}>
        {/* feedback about a broken feedback modal would only throw again */}
        {modal.widget === "sendFeedback" ? null : (
          <Button icon="bug" onClick={onReportIssue}>
            {T(["menu.help.report_issue"])}
          </Button>
        )}
        <Filler />
        <Button className="modal-enter" primary onClick={onClose}>
          {T(["prompt.action.close"])}
        </Button>
      </div>
    </div>
  );
};

interface Props {
  modal: Modal;
  children: React.ReactNode;
}

interface State {
  error?: any;
  hasError: boolean;
}

// error boundaries can only be written as classes. Catches render errors
// of one modal, so they don't take the whole window down
class ModalBoundary extends React.PureComponent<Props, State> {
  override state: State = { hasError: false };

  static getDerivedStateFromError(error: any): State {
    return { hasError: true, error };
  }

  override componentDidCatch(error: any, info: any) {
    console.error(
      `Modal ${this.props.modal.widget ?? "(no widget)"} threw:`,
      error,
      info?.componentStack
    );
  }

  override render() {
    if (this.state.hasError) {
      return <ModalError modal={this.props.modal} error={this.state.error} />;
    }
    return this.props.children;
  }
}

export default ModalBoundary;
