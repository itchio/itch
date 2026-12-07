import { actions } from "common/actions";
import urls from "common/constants/urls";
import { fileSize } from "common/format/filesize";
import { SetupOperation } from "common/types";
import React from "react";
import Button from "renderer/basics/Button";
import Icon from "renderer/basics/Icon";
import Link from "renderer/basics/Link";
import LoadingCircle from "renderer/basics/LoadingCircle";
import { useAppDispatch, useAppSelector } from "renderer/hooks/redux";
import { T } from "renderer/t";
import DownloadProgressSpan from "renderer/basics/DownloadProgressSpan";
import modals from "renderer/modals";
import { ambientWind } from "common/util/navigation";
import styles from "renderer/scenes/GateScene/BlockingOperation.module.css";

interface Props {
  blockingOperation: SetupOperation;
}

const BlockingOperation = ({ blockingOperation }: Props) => {
  const dispatch = useAppDispatch();
  const windows = useAppSelector((rs) => rs.system.windows);

  const { message, icon, progressInfo } = blockingOperation;
  const hasError = icon === "error";
  const {
    bps = 0,
    eta = 0,
    doneBytes = 0,
    totalBytes = 0,
  } = progressInfo ?? {};

  const viewLog = () => {
    dispatch(
      actions.openModal(
        modals.showError.make({
          wind: ambientWind(),
          title: "Setup",
          message: ["login.status.setup_failure", { error: "" }],
          widgetParams: {
            rawError: blockingOperation.rawError,
            log: blockingOperation.log || "",
            forceDetails: true,
            showSendReport: true,
          },
          buttons: ["ok"],
        })
      )
    );
  };

  return (
    <div className={styles.operation}>
      <div className={styles.message}>
        {hasError ? (
          <Icon icon={icon} />
        ) : (
          <LoadingCircle
            wide
            progress={progressInfo ? progressInfo.progress : -1}
          />
        )}
        {T(message)}
      </div>
      {doneBytes > 0 ? (
        <div className={styles.progress}>
          {fileSize(doneBytes)} / {fileSize(totalBytes)}
          {bps !== 0 || eta !== 0 ? (
            <>
              {" @ "}
              <DownloadProgressSpan
                eta={eta}
                bps={bps}
                downloadsPaused={false}
              />
            </>
          ) : null}
        </div>
      ) : null}
      {hasError ? (
        <>
          <div className={styles.errorActions}>
            <Button
              icon="repeat"
              label={T(["login.action.retry_setup"])}
              onClick={() => dispatch(actions.retrySetup({}))}
            />
            <Button
              icon="bug"
              label={T(["grid.item.open_debug_log"])}
              onClick={viewLog}
            />
          </div>
          {windows ? (
            <p className={styles.antivirus}>
              <Icon icon="lifebuoy" />
              {T(["login.status.antivirus_warning"])}{" "}
              <Link
                label={T(["toast.actions.learn_more"])}
                onClick={() =>
                  dispatch(
                    actions.openInExternalBrowser({
                      url: urls.windowsAntivirus,
                    })
                  )
                }
              />
            </p>
          ) : null}
        </>
      ) : null}
    </div>
  );
};

export default BlockingOperation;
