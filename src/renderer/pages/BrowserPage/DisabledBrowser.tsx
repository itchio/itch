import { actions } from "common/actions";
import React from "react";
import Link from "renderer/basics/Link";
import { useAppDispatch } from "renderer/hooks/redux";
import styles from "renderer/pages/BrowserPage/DisabledBrowser.module.css";
import { T } from "renderer/t";

const DisabledBrowser = () => {
  const dispatch = useAppDispatch();

  return (
    <div className={styles.container}>
      {T(["browser.disabled"])}
      <Link
        label={T(["browser.reenable"])}
        onClick={() =>
          dispatch(actions.updatePreferences({ disableBrowser: false }))
        }
      />
    </div>
  );
};

export default DisabledBrowser;
