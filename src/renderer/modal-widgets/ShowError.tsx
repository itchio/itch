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
import styled from "renderer/styles";
import { T } from "renderer/t";
import { ModalWidgetProps } from "common/modals";
import Log from "renderer/pages/AppLogPage/Log";

const StyledLog = styled(Log)`
  table,
  tbody {
    min-height: 180px;
  }

  padding-bottom: 1em;
`;

const Pre = styled.pre`
  max-height: 10em;
  overflow-y: scroll;
  background: ${(props) => props.theme.sidebarBackground};
  padding: 1em;
  line-height: 1.4;
  margin-bottom: 1em;
  white-space: pre-wrap;
`;

const ContainerDiv = styled.div`
  details {
    padding-left: 1em;

    summary {
      color: ${(props) => props.theme.secondaryText};
      margin-left: -1em;
      margin-bottom: 1em;
      padding: 0.2m;

      &:active,
      &:focus {
        outline: 0;
      }

      &:hover {
        cursor: pointer;
      }
    }
  }

  p.butler-version {
    color: ${(props) => props.theme.secondaryText};
  }
`;

const ReportLabel = styled.label`
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 6px;

  &:hover {
    cursor: pointer;
  }

  transition: color 0.4s;
  color: ${(props) => props.theme.secondaryText};

  &:not(.enabled) {
    opacity: 0.8;
  }
`;

const GameRow = styled.div`
  margin: 5px 20px;
  padding: 8px;
  display: flex;
  flex-direction: row;
  align-items: center;
  border-radius: 4px;

  background: rgba(0, 0, 0, 0.2);

  .cover-container {
    width: 32px;
    margin-right: 10px;
  }
`;

type Props = ModalWidgetProps<ShowErrorParams, ShowErrorResponse>;

const GameLink = ({ game }: { game: NonNullable<ShowErrorParams["game"]> }) => {
  const dispatch = useAppDispatch();
  const { stillCoverUrl, coverUrl, id, title } = game;

  return (
    <GameRow>
      <div className="cover-container">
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
    </GameRow>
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
          <ContainerDiv>
            <details>
              <summary>{T(["prompt.show_error.details_for_nerds"])}</summary>
              <details open>
                <summary>
                  {T(["prompt.show_error.details_for_nerds.event_log"])}
                </summary>
                <StyledLog log={log} />
                {ed && ed.butlerVersion ? (
                  <p className="butler-version">
                    butler version: {ed.butlerVersion}
                  </p>
                ) : null}
              </details>
              {errorLines.length == 1 ? null : (
                <details>
                  <summary>
                    {T(["prompt.show_error.details_for_nerds.stack_trace"])}
                  </summary>
                  <Pre>
                    {ed && ed.butlerVersion ? `For: ${ed.butlerVersion}\n` : ""}
                    {errorLines.slice(1).join("\n")}
                  </Pre>
                </details>
              )}
            </details>
          </ContainerDiv>
          {showSendReport ? (
            <ReportLabel className={classNames({ enabled: sendReport })}>
              <Checkbox
                checked={sendReport}
                onChange={(ev) => setSendReport(ev.currentTarget.checked)}
              />
              {T(["prompt.show_error.send_report"])}
            </ReportLabel>
          ) : null}
        </ModalWidgetDiv>
      ) : null}
    </>
  );
};

export default ShowError;
