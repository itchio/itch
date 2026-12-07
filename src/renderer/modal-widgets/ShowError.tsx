import classNames from "classnames";
import { actions } from "common/actions";
import {
  getErrorStack,
  getRpcErrorData,
  isInternalError,
} from "common/butlerd/errors";
import { ShowErrorParams, ShowErrorResponse } from "common/modals/types";
import React, { useLayoutEffect, useState } from "react";
import Checkbox from "renderer/basics/Checkbox";
import Cover from "renderer/basics/Cover";
import Link from "renderer/basics/Link";
import { useAppDispatch } from "renderer/hooks/redux";
import { ModalWidgetDiv } from "renderer/modal-widgets/styles";
import { T } from "renderer/t";
import { ModalWidgetProps } from "common/modals";
import Log from "renderer/pages/AppLogPage/Log";
import styles from "./ShowError.module.css";

type Props = ModalWidgetProps<ShowErrorParams, ShowErrorResponse>;

const GameLink = ({ game }: { game: NonNullable<ShowErrorParams["game"]> }) => {
  const dispatch = useAppDispatch();
  const { stillCoverUrl, coverUrl, id, title } = game;

  return (
    <div className={styles.game}>
      <div className={styles.cover}>
        <Cover
          hover={false}
          showGifMarker={false}
          stillCoverUrl={stillCoverUrl}
          coverUrl={coverUrl}
          gameId={id}
        />
      </div>
      <Link
        onClick={() =>
          dispatch(actions.openInExternalBrowser({ url: game.url }))
        }
        label={title}
      />
    </div>
  );
};

const ShowError = ({ modal, updatePayload }: Props) => {
  const { game, rawError, log, forceDetails, showSendReport } =
    modal.widgetParams;
  const [sendReport, setSendReport] = useState(!!showSendReport);

  // layout effect, the dialog's button must never see an older choice
  useLayoutEffect(() => {
    updatePayload({ sendReport });
  }, [sendReport]);

  const showDetails = isInternalError(rawError) || forceDetails;
  const ed = getRpcErrorData(rawError);
  const errorLines = (getErrorStack(rawError) || "Unknown error").split("\n");

  return (
    <>
      {game ? <GameLink game={game} /> : null}
      {showDetails ? (
        <ModalWidgetDiv>
          <details className={styles.details}>
            <summary>{T(["prompt.show_error.details_for_nerds"])}</summary>
            <details className={styles.details} open>
              <summary>
                {T(["prompt.show_error.details_for_nerds.event_log"])}
              </summary>
              <Log className={styles.log} log={log} />
              {ed && ed.butlerVersion ? (
                <p className={styles.butlerVersion}>
                  butler version: {ed.butlerVersion}
                </p>
              ) : null}
            </details>
            {errorLines.length == 1 ? null : (
              <details className={styles.details}>
                <summary>
                  {T(["prompt.show_error.details_for_nerds.stack_trace"])}
                </summary>
                <pre className={styles.stack}>
                  {ed && ed.butlerVersion ? `For: ${ed.butlerVersion}\n` : ""}
                  {errorLines.slice(1).join("\n")}
                </pre>
              </details>
            )}
          </details>
          {showSendReport ? (
            <label
              className={classNames(
                styles.report,
                sendReport && styles.enabled
              )}
            >
              <Checkbox
                checked={sendReport}
                onChange={(ev) => setSendReport(ev.currentTarget.checked)}
              />
              {T(["prompt.show_error.send_report"])}
            </label>
          ) : null}
        </ModalWidgetDiv>
      ) : null}
    </>
  );
};

export default ShowError;
