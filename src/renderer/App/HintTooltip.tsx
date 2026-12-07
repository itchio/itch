import {
  DATE_FORMAT,
  formatDate,
  formatPreciseDurationAsMessage,
} from "common/format/datetime";
import React from "react";
import ReactHintFactory from "react-hint";
import { useIntl } from "react-intl";
import { TString } from "renderer/t";
import styles from "./HintTooltip.module.css";

const ReactHint = ReactHintFactory(React);

/**
 * Renders `data-rh` tooltips for elements near its mount point. Mounted
 * once in Layout for the app, and once inside the modal <dialog>: the
 * dialog lives in the browser's top layer, which no outside element can
 * paint above, so it needs its own instance.
 */
const HintTooltip = () => {
  const intl = useIntl();

  const renderContent = (target: HTMLElement) => {
    let { rh } = target.dataset;
    if (!rh) {
      return null;
    }

    const firstChar = rh[0];
    if (firstChar === "[" || firstChar === "{" || firstChar === `"`) {
      try {
        const obj = JSON.parse(rh);
        if (Array.isArray(obj)) {
          rh = TString(intl, obj);
        } else if (obj.hasOwnProperty("date")) {
          rh = formatDate(new Date(obj.date), intl.locale, DATE_FORMAT);
        } else if (obj.hasOwnProperty("duration")) {
          const durationMsg = formatPreciseDurationAsMessage(obj.duration);
          rh = TString(intl, [durationMsg.id, durationMsg.values]);
        } else {
          rh = obj;
        }
      } catch (e) {
        // muffin
      }
    }
    if (!rh) {
      return null;
    }

    return <div className="react-hint__content">{rh}</div>;
  };

  return (
    <div className={styles.container}>
      <ReactHint events onRenderContent={renderContent} />
    </div>
  );
};

export default HintTooltip;
