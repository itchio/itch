import { actions } from "common/actions";
import { showInExplorerString } from "common/format/show-in-explorer";
import React, { useEffect, useState } from "react";
import ErrorState from "renderer/basics/ErrorState";
import IconButton from "renderer/basics/IconButton";
import Link from "renderer/basics/Link";
import LoadingCircle from "renderer/basics/LoadingCircle";
import {
  dispatchTabPageUpdate,
  dispatchTabReloaded,
} from "renderer/helpers/tab-utils";
import { useAppDispatch } from "renderer/hooks/redux";
import { useTab } from "renderer/hooks/useTab";
import Log from "renderer/pages/AppLogPage/Log";
import { MeatProps } from "renderer/scenes/HubScene/Meats/types";
import Page from "renderer/pages/common/Page";
import styles from "renderer/pages/AppLogPage/AppLogPage.module.css";
import { T } from "renderer/t";
import { files } from "renderer/bridge";

const AppLogPage = ({ sequence }: MeatProps) => {
  const tab = useTab();
  const dispatch = useAppDispatch();
  const [log, setLog] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    dispatchTabPageUpdate({ tab, dispatch }, { label: ["sidebar.applog"] });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let stale = false;
    setLoading(true);
    setError(null);
    (async () => {
      const log = await files.readAppLog();
      if (stale) return;
      setLog(log);
      setError(null);
    })()
      .catch((e) => {
        if (!stale) setError(e);
      })
      .then(() => {
        if (!stale) setLoading(false);
      });
    return () => {
      stale = true;
    };
  }, [sequence]);

  const onOpenAppLog = () => {
    dispatch(actions.openAppLog({}));
  };

  const onReload = () => {
    dispatchTabReloaded({ tab, dispatch });
  };

  return (
    <Page>
      <div className={styles.content}>
        {error ? <ErrorState error={error} /> : null}
        <Log
          // Log only scrolls to the newest entries when it mounts
          key={log === null ? "pending" : "loaded"}
          log={log ?? ""}
          extraControls={
            <div className={styles.controls}>
              <Link onClick={onOpenAppLog} label={T(showInExplorerString())} />
              {loading ? (
                <LoadingCircle />
              ) : (
                <IconButton icon="repeat" onClick={onReload} />
              )}
            </div>
          }
        />
      </div>
    </Page>
  );
};

export default AppLogPage;
