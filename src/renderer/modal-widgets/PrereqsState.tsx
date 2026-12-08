import { PrereqStatus } from "common/butlerd/messages";
import { PrereqsStateParams, PrereqsStateResponse } from "common/modals/types";
import React from "react";
import LoadingCircle from "renderer/basics/LoadingCircle";
import { ModalWidgetDiv } from "renderer/modal-widgets/styles";
import { T } from "renderer/t";
import { ModalWidgetProps } from "common/modals";
import DownloadProgressSpan from "renderer/basics/DownloadProgressSpan";
import styles from "./PrereqsState.module.css";

type Props = ModalWidgetProps<PrereqsStateParams, PrereqsStateResponse>;

const PrereqsState = ({ modal }: Props) => {
  const { gameTitle, tasks } = modal.widgetParams;

  return (
    <ModalWidgetDiv>
      <p>{T(["prereq.explanation", { title: gameTitle }])}</p>

      <ul className={styles.rows}>
        {Object.entries(tasks).map(([name, v]) => {
          let progress: number | undefined = v.progress;
          if (v.status === PrereqStatus.Installing) {
            progress = undefined; // indeterminate
          } else if (v.status === PrereqStatus.Done) {
            progress = 1;
          }

          return (
            <li key={name} className={styles.row} style={{ order: v.order }}>
              <LoadingCircle progress={progress} />
              <div>
                <div>{v.fullName}</div>
                <div className={styles.status}>
                  {v.status === "downloading" && v.progress ? (
                    <DownloadProgressSpan
                      eta={v.eta}
                      bps={v.bps}
                      downloadsPaused={false}
                    />
                  ) : (
                    T([`prereq.status.${v.status}`])
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </ModalWidgetDiv>
  );
};

export default PrereqsState;
