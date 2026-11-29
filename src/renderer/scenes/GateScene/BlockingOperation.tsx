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
import styled from "renderer/styles";
import { T } from "renderer/t";
import DownloadProgressSpan from "renderer/basics/DownloadProgressSpan";
import modals from "renderer/modals";
import { ambientWind } from "common/util/navigation";

const BlockingOperationDiv = styled.div`
  font-size: ${(props) => props.theme.fontSizes.large};

  .message {
    padding: 1em;
    display: flex;
    flex-direction: row;
    justify-content: center;
    white-space: pre-wrap;
    max-height: 150px;
    overflow-y: auto;
    user-select: initial;
  }

  .antivirus-message {
    background: rgba(0, 0, 0, 0.3);
    margin: 1em 0;
    padding: 1em;
  }

  .progress {
    padding: 1em;
    font-size: ${(props) => props.theme.fontSizes.smaller};
    color: ${(props) => props.theme.secondaryText};
    text-align: center;
  }

  .error-actions {
    padding: 1em;
    display: flex;
    flex-direction: row;
    justify-content: center;
  }
`;

const Spacer = styled.div`
  display: inline-block;
  height: 1px;
  min-width: 8px;
`;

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
    <BlockingOperationDiv>
      <div className="message">
        {hasError ? (
          <Icon icon={icon} />
        ) : (
          <LoadingCircle
            wide
            progress={progressInfo ? progressInfo.progress : -1}
          />
        )}
        <Spacer />
        {T(message)}
      </div>
      {doneBytes > 0 ? (
        <div className="progress">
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
          <div className="error-actions">
            <Button
              icon="repeat"
              label={T(["login.action.retry_setup"])}
              onClick={() => dispatch(actions.retrySetup({}))}
            />
            <Spacer />
            <Button
              icon="bug"
              label={T(["grid.item.open_debug_log"])}
              onClick={viewLog}
            />
          </div>
          {windows ? (
            <p className="antivirus-message">
              <Icon icon="lifebuoy" />
              <Spacer />
              {T(["login.status.antivirus_warning"])}
              <Spacer />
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
    </BlockingOperationDiv>
  );
};

export default BlockingOperation;
