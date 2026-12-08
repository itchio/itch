import { getErrorStack } from "common/butlerd/errors";
import { actions } from "common/actions";
import { fillShape } from "common/format/shape";
import { ModalWidgetProps } from "common/modals";
import { SendFeedbackParams, SendFeedbackResponse } from "common/modals/types";
import { RootState } from "common/types";
import { ambientWind } from "common/util/navigation";
import React, { useEffect, useState } from "react";
import { useIntl } from "react-intl";
import { useStore } from "react-redux";
import { TabList, TabPanel } from "renderer/basics/Tabs";
import Button from "renderer/basics/Button";
import Checkbox from "renderer/basics/Checkbox";
import Filler from "renderer/basics/Filler";
import Link from "renderer/basics/Link";
import LoadingCircle from "renderer/basics/LoadingCircle";
import { doAsync } from "renderer/helpers/doAsync";
import { useAppDispatch } from "renderer/hooks/redux";
import { ModalWidgetDiv } from "renderer/modal-widgets/styles";
import Label from "renderer/pages/PreferencesPage/Label";
import { T, TString } from "renderer/t";
import { ModalButtons, ModalButtonSpacer } from "renderer/basics/modal-styles";
import { sysinfo } from "renderer/bridge";
import classNames from "classnames";
import styles from "./SendFeedback.module.css";

enum ReportStage {
  Filling,
  Uploading,
  Done,
  Failed,
}

const daleURL = "https://dale.itch.zone";

// nested objects and lists, as indented blocks
const SystemValue = ({ value }: { value: any }) => {
  if (Array.isArray(value)) {
    return (
      <>
        {value.map((x, i) => (
          <div className={styles.systemBlock} key={i}>
            <em>#{i + 1}</em>
            <div className={styles.systemBlock}>
              <SystemValue value={x} />
            </div>
          </div>
        ))}
      </>
    );
  }

  if (typeof value === "object" && value !== null) {
    return (
      <>
        {Object.keys(value).map((k) =>
          typeof value[k] !== "object" ? (
            <div key={k}>
              <em>{k}</em> {value[k]}
            </div>
          ) : (
            <div key={k}>
              <em>{k}</em>
              <div className={styles.systemBlock}>
                <SystemValue value={value[k]} />
              </div>
            </div>
          )
        )}
      </>
    );
  }

  return <>{value}</>;
};

const Uploading = () => (
  <ModalWidgetDiv className={styles.sendFeedback}>
    <div className={styles.callToAction}>
      <LoadingCircle progress={-1} />
      <span>{T(["send_feedback.send.sending"])}</span>
    </div>
  </ModalWidgetDiv>
);

interface DoneProps {
  reportURL: string | undefined;
  onClose: () => void;
}

const Done = ({ reportURL, onClose }: DoneProps) => {
  const dispatch = useAppDispatch();

  return (
    <ModalWidgetDiv className={styles.sendFeedback}>
      <p>{T(["send_feedback.success.intro"])}</p>
      <div className={styles.callToAction}>
        <Button
          className={styles.bigButton}
          icon="folder-open"
          wide
          fat
          onClick={() => {
            if (reportURL) {
              dispatch(actions.openInExternalBrowser({ url: reportURL }));
            }
          }}
        >
          {T(["send_feedback.success.view_report"])}
        </Button>
        <span>{T(["send_feedback.success.view_report.delete"])}</span>
      </div>
      <p>{T(["send_feedback.success.thanks"])}</p>
      <p>{T(["send_feedback.success.promise"])}</p>
      <Filler />
      <ModalButtons>
        <Button icon={"cross"} onClick={onClose}>
          {T(["send_feedback.nav.close"])}
        </Button>
      </ModalButtons>
    </ModalWidgetDiv>
  );
};

interface FailedProps {
  errorMessage: string | undefined;
  onClose: () => void;
}

const Failed = ({ errorMessage, onClose }: FailedProps) => (
  <ModalWidgetDiv className={styles.sendFeedback}>
    <p>{T(["send_feedback.error.intro"])}</p>
    <div className={classNames(styles.block, styles.info)}>{errorMessage}</div>
    <Filler />
    <ModalButtons>
      <Button icon={"cross"} onClick={onClose}>
        {T(["send_feedback.nav.close"])}
      </Button>
    </ModalButtons>
  </ModalWidgetDiv>
);

type Props = ModalWidgetProps<SendFeedbackParams, SendFeedbackResponse>;

const SendFeedback = ({ modal }: Props) => {
  const dispatch = useAppDispatch();
  const intl = useIntl();
  const store = useStore<RootState>();

  const [stage, setStage] = useState(ReportStage.Filling);
  const [message, setMessage] = useState("Dear itch app team, ");
  const [system, setSystem] = useState<any>(null);
  const [includeSystemInfo, setIncludeSystemInfo] = useState(true);
  const [tabIndex, setTabIndex] = useState(0);
  const [reportURL, setReportURL] = useState<string | undefined>(undefined);
  const [errorMessage, setErrorMessage] = useState<string | undefined>(
    undefined
  );

  useEffect(() => {
    doAsync(async () => {
      try {
        const { cpu, graphics, osInfo } = await sysinfo.report();
        const broth = fillShape(store.getState().broth.packages, {
          "*": {
            stage: true,
            version: true,
          },
        });
        setSystem({ cpu, graphics, osInfo, broth });
      } catch (e) {
        setSystem({
          state: `Could not gather system information: ${getErrorStack(e)}`,
        });
      }
    });
  }, []);

  const onBailOut = () => {
    dispatch(actions.closeModal({ wind: ambientWind(), id: modal.id }));
  };

  const onSend = () => {
    setStage(ReportStage.Uploading);

    doAsync(async () => {
      const { log } = modal.widgetParams;
      try {
        const params = new URLSearchParams();
        if (includeSystemInfo) {
          params.set("system", JSON.stringify(system, null, 2));
        } else {
          params.set("system", "(redacted)");
        }
        params.set(
          "log",
          `
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
> Message
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

${message}

~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
> Log
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

${log}
`
        );
        const body = await fetch(daleURL, {
          method: "post",
          // fetch *can* take a URLSearchParams, thank you very much
          body: params as any,
        });
        if (body.status != 200) {
          throw new Error(
            `Post ${daleURL}: got HTTP ${
              body.status
            }. Body: ${await body.text()}`
          );
        }
        const res = await body.json();
        if (res.success) {
          setReportURL(`${daleURL}/${res.id}`);
          setStage(ReportStage.Done);
          return;
        }

        throw new Error(
          `Creating report failed: ${JSON.stringify(res, null, 2)}`
        );
      } catch (e) {
        setErrorMessage(getErrorStack(e));
        setStage(ReportStage.Failed);
      }
    });
  };

  if (stage === ReportStage.Uploading) {
    return <Uploading />;
  }
  if (stage === ReportStage.Done) {
    return <Done reportURL={reportURL} onClose={onBailOut} />;
  }
  if (stage === ReportStage.Failed) {
    return <Failed errorMessage={errorMessage} onClose={onBailOut} />;
  }

  return (
    <ModalWidgetDiv className={styles.sendFeedback}>
      <div>
        <TabList
          id="send-feedback"
          labels={[
            T(["send_feedback.steps.your_message"]),
            T(["send_feedback.steps.system_info"]),
            T(["send_feedback.steps.send"]),
          ]}
          selectedIndex={tabIndex}
          onSelect={setTabIndex}
        />
        <TabPanel id="send-feedback" selectedIndex={tabIndex}>
          {tabIndex === 0 ? (
            <>
              <p>{T(["send_feedback.describe_issue"])}</p>
              <textarea
                className={classNames(styles.block, styles.message)}
                autoFocus
                onChange={(ev) => setMessage(ev.currentTarget.value)}
                value={message}
              />
              <p>{T(["send_feedback.reminders.header"])}</p>
              <ul className={styles.list}>
                <li>{T(["send_feedback.reminders.we_are_humans"])}</li>
                <li>{T(["send_feedback.reminders.be_precise"])}</li>
                <li>
                  {T(["send_feedback.reminders.include_reproduce_steps"])}
                </li>
                <li>{T(["send_feedback.reminders.mention_itchio_account"])}</li>
              </ul>
              <p>{T(["send_feedback.reminders.thanks"])}</p>
              <Link
                className={styles.externalLink}
                onClick={() => {
                  dispatch(
                    actions.openInExternalBrowser({ url: `${daleURL}/` })
                  );
                }}
              >
                {T(["send_feedback.questions.where_does_report_go"])}
              </Link>
            </>
          ) : null}

          {tabIndex === 1 ? (
            <>
              <p>{T(["send_feedback.consent.please_review"])}</p>
              <div className={classNames(styles.block, styles.info)}>
                {includeSystemInfo ? (
                  <div className={styles.systemInfo}>
                    <SystemValue
                      value={
                        system ?? { state: TString(intl, ["sidebar.loading"]) }
                      }
                    />
                  </div>
                ) : (
                  <span>({T(["send_feedback.consent.redacted"])})</span>
                )}
              </div>
              <p>{T(["send_feedback.consent.system_info_helps_us"])}</p>
              <Label className={styles.includeLabel} active={includeSystemInfo}>
                <Checkbox
                  checked={includeSystemInfo}
                  onChange={(e) =>
                    setIncludeSystemInfo(e.currentTarget.checked)
                  }
                />
                <span>{T(["send_feedback.consent.include_in_report"])}</span>
              </Label>
            </>
          ) : null}

          {tabIndex === 2 ? (
            <>
              <p>{T(["send_feedback.send.secret_url"])}</p>
              <p>{T(["send_feedback.send.secret_url.feature_list"])}</p>
              <ul className={styles.list}>
                <li>
                  {T(["send_feedback.send.secret_url.feature_list.view"])}
                </li>
                <li>
                  {T(["send_feedback.send.secret_url.feature_list.delete"])}
                </li>
              </ul>
              <div className={styles.callToAction}>
                <Button
                  className={styles.bigButton}
                  icon={"upload-to-cloud"}
                  fat
                  wide
                  primary
                  disabled={includeSystemInfo && system === null}
                  onClick={onSend}
                >
                  {T(["send_feedback.send.do_send"])}
                </Button>
              </div>
              <p>{T(["send_feedback.final_thanks"])}</p>
            </>
          ) : null}
        </TabPanel>
      </div>
      <Filler />
      <ModalButtons>
        <Button onClick={onBailOut}>{T(["prompt.action.cancel"])}</Button>
        <Filler />
        <Button
          icon={"arrow-left"}
          disabled={tabIndex <= 0}
          onClick={() => setTabIndex((index) => index - 1)}
        >
          {T(["send_feedback.nav.previous"])}
        </Button>
        <ModalButtonSpacer />
        <Button
          icon={"arrow-right"}
          primary
          disabled={tabIndex >= 2}
          onClick={() => setTabIndex((index) => index + 1)}
        >
          {T(["send_feedback.nav.next"])}
        </Button>
      </ModalButtons>
    </ModalWidgetDiv>
  );
};

export default SendFeedback;
