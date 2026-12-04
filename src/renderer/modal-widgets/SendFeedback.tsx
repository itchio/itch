import { getErrorStack } from "common/butlerd/errors";
import { actions } from "common/actions";
import { fillShape } from "common/format/shape";
import { ModalWidgetProps } from "common/modals";
import { SendFeedbackParams, SendFeedbackResponse } from "common/modals/types";
import { RootState } from "common/types";
import { ambientWind } from "common/util/navigation";
import React, { useEffect, useState } from "react";
import { useStore } from "react-redux";
import { Tab, TabList, TabPanel, Tabs } from "react-tabs";
import Button from "renderer/basics/Button";
import Checkbox from "renderer/basics/Checkbox";
import Filler from "renderer/basics/Filler";
import LoadingCircle from "renderer/basics/LoadingCircle";
import { doAsync } from "renderer/helpers/doAsync";
import { useAppDispatch } from "renderer/hooks/redux";
import { ModalWidgetDiv } from "renderer/modal-widgets/styles";
import Label from "renderer/pages/PreferencesPage/Label";
import styled, { css } from "renderer/styles";
import { T } from "renderer/t";
import { ModalButtons, ModalButtonSpacer } from "renderer/basics/modal-styles";
import { sysinfo } from "renderer/bridge";

enum ReportStage {
  Filling,
  Uploading,
  Done,
  Failed,
}

const blockStyle = css`
  margin: 1em 0 0;
  padding: 0.5em;
  font-family: inherit;
  font-size: inherit;
  background: rgba(0, 0, 0, 0.4);
  border: 1px solid ${(props) => props.theme.inputBorder};
  color: ${(props) => props.theme.baseText};
  line-height: 1.4;

  width: 100%;
`;

const OurLabel = styled(Label)`
  margin: 1em 0 0;
`;

const MessageArea = styled.textarea`
  ${blockStyle};

  height: 200px;
`;

const InfoBlock = styled.div`
  ${blockStyle};
  width: 100%;
  font-family: inherit;
  font-size: inherit;

  white-space: pre-wrap;
  overflow-y: auto;

  height: 300px;
`;

const CallToAction = styled.div`
  width: 100%;
  height: 250px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1em;
`;

const BigButton = styled(Button)`
  font-size: 150% !important;
`;

const SystemInfo = styled.div`
  em {
    color: ${(props) => props.theme.secondaryText};
  }
`;

const SystemBlock = styled.div`
  padding-left: 1em;
`;

const SendFeedbackDiv = styled(ModalWidgetDiv)`
  min-width: 800px;
  max-width: 800px;
  min-height: 600px;
  max-height: 600px;
  display: flex;
  flex-direction: column;

  p {
    line-height: 1.4;
    margin: 1em 0 0;

    ul {
      list-style-type: disc;
      padding-left: 2em;
    }
  }
`;

const ExternalLink = styled.div`
  color: ${(props) => props.theme.secondaryText};
  text-decoration: underline;

  &:hover {
    cursor: pointer;
  }

  &:after {
    content: " ↗";
  }
`;

const daleURL = "https://dale.itch.zone";

// nested objects and lists, as indented blocks
const SystemValue = ({ value }: { value: any }) => {
  if (Array.isArray(value)) {
    return (
      <>
        {value.map((x, i) => (
          <SystemBlock key={i}>
            <em>#{i + 1}</em>
            <SystemBlock>
              <SystemValue value={x} />
            </SystemBlock>
          </SystemBlock>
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
              <SystemBlock>
                <SystemValue value={value[k]} />
              </SystemBlock>
            </div>
          )
        )}
      </>
    );
  }

  return <>{value}</>;
};

const Uploading = () => (
  <SendFeedbackDiv>
    <CallToAction>
      <LoadingCircle progress={-1} />
      <span>{T(["send_feedback.send.sending"])}</span>
    </CallToAction>
  </SendFeedbackDiv>
);

interface DoneProps {
  reportURL: string | undefined;
  onClose: () => void;
}

const Done = ({ reportURL, onClose }: DoneProps) => {
  const dispatch = useAppDispatch();

  return (
    <SendFeedbackDiv>
      <p>{T(["send_feedback.success.intro"])}</p>
      <CallToAction>
        <BigButton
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
        </BigButton>
        <span>{T(["send_feedback.success.view_report.delete"])}</span>
      </CallToAction>
      <p>{T(["send_feedback.success.thanks"])}</p>
      <p>{T(["send_feedback.success.promise"])}</p>
      <Filler />
      <ModalButtons>
        <Button icon={"cross"} onClick={onClose}>
          {T(["send_feedback.nav.close"])}
        </Button>
      </ModalButtons>
    </SendFeedbackDiv>
  );
};

interface FailedProps {
  errorMessage: string | undefined;
  onClose: () => void;
}

const Failed = ({ errorMessage, onClose }: FailedProps) => (
  <SendFeedbackDiv>
    <p>{T(["send_feedback.error.intro"])}</p>
    <InfoBlock>{errorMessage}</InfoBlock>
    <Filler />
    <ModalButtons>
      <Button icon={"cross"} onClick={onClose}>
        {T(["send_feedback.nav.close"])}
      </Button>
    </ModalButtons>
  </SendFeedbackDiv>
);

type Props = ModalWidgetProps<SendFeedbackParams, SendFeedbackResponse>;

const SendFeedback = ({ modal }: Props) => {
  const dispatch = useAppDispatch();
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
    <SendFeedbackDiv>
      <Tabs selectedIndex={tabIndex} onSelect={(index) => setTabIndex(index)}>
        <TabList>
          <Tab>{T(["send_feedback.steps.your_message"])}</Tab>
          <Tab>{T(["send_feedback.steps.system_info"])}</Tab>
          <Tab>{T(["send_feedback.steps.send"])}</Tab>
        </TabList>

        <TabPanel>
          <p>{T(["send_feedback.describe_issue"])}</p>
          <MessageArea
            autoFocus
            onChange={(ev) => setMessage(ev.currentTarget.value)}
            value={message}
          />
          <p>{T(["send_feedback.reminders.header"])}</p>
          <p>
            <ul>
              <li>{T(["send_feedback.reminders.we_are_humans"])}</li>
              <li>{T(["send_feedback.reminders.be_precise"])}</li>
              <li>{T(["send_feedback.reminders.include_reproduce_steps"])}</li>
              <li>{T(["send_feedback.reminders.mention_itchio_account"])}</li>
            </ul>
          </p>
          <p>{T(["send_feedback.reminders.thanks"])}</p>
          <p>
            <ExternalLink
              onClick={(ev) => {
                ev.preventDefault();
                dispatch(actions.openInExternalBrowser({ url: `${daleURL}/` }));
              }}
            >
              {T(["send_feedback.questions.where_does_report_go"])}
            </ExternalLink>
          </p>
        </TabPanel>

        <TabPanel>
          <p>{T(["send_feedback.consent.please_review"])}</p>
          <InfoBlock>
            {includeSystemInfo ? (
              <SystemInfo>
                <SystemValue value={system ?? { state: "Loading..." }} />
              </SystemInfo>
            ) : (
              <span>({T(["send_feedback.consent.redacted"])})</span>
            )}
          </InfoBlock>
          <p>{T(["send_feedback.consent.system_info_helps_us"])}</p>
          <OurLabel active={includeSystemInfo}>
            <Checkbox
              checked={includeSystemInfo}
              onChange={(e) => setIncludeSystemInfo(e.currentTarget.checked)}
            />
            <span>{T(["send_feedback.consent.include_in_report"])}</span>
          </OurLabel>
        </TabPanel>

        <TabPanel>
          <p>{T(["send_feedback.send.secret_url"])}</p>
          <p>{T(["send_feedback.send.secret_url.feature_list"])}</p>
          <p>
            <ul>
              <li>{T(["send_feedback.send.secret_url.feature_list.view"])}</li>
              <li>
                {T(["send_feedback.send.secret_url.feature_list.delete"])}
              </li>
            </ul>
          </p>
          <CallToAction>
            <BigButton
              icon={"upload-to-cloud"}
              fat
              wide
              primary
              disabled={includeSystemInfo && system === null}
              onClick={onSend}
            >
              {T(["send_feedback.send.do_send"])}
            </BigButton>
          </CallToAction>
          <p>{T(["send_feedback.final_thanks"])}</p>
        </TabPanel>
      </Tabs>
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
    </SendFeedbackDiv>
  );
};

export default SendFeedback;
