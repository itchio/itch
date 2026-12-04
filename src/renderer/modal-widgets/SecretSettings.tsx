import { asError } from "common/butlerd/errors";
import { actions } from "common/actions";
import { ambientWind } from "common/util/navigation";
import * as messages from "common/butlerd/messages";
import {
  SecretSettingsParams,
  SecretSettingsResponse,
} from "common/modals/types";
import { RootState } from "common/types";
import React from "react";
import { useStore } from "react-redux";
import Button from "renderer/basics/Button";
import Checkbox from "renderer/basics/Checkbox";
import { rcall } from "renderer/butlerd/rcall";
import { doAsync } from "renderer/helpers/doAsync";
import { useAppDispatch, useAppSelector } from "renderer/hooks/redux";
import { ModalWidgetDiv } from "renderer/modal-widgets/styles";
import styled from "renderer/styles";
import { ModalWidgetProps } from "common/modals";
import modals from "renderer/modals";
import { electron, butlerd } from "renderer/bridge";
import { onRequest } from "common/helpers/bridge";
import { recordingLogger } from "common/logger";
import { rendererLogger } from "renderer/logger";

const ControlsDiv = styled.div`
  display: flex;
  align-items: flex-start;
  flex-flow: row wrap;
  max-width: 600px;

  .control {
    margin: 8px;
  }

  label {
    padding: 8px;
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 6px;
    border-left: 2px solid ${(props) => props.theme.prefBorder};
  }
`;

type Props = ModalWidgetProps<SecretSettingsParams, SecretSettingsResponse>;

// debug tools behind a secret click
const SecretSettings = ({ modal }: Props) => {
  const dispatch = useAppDispatch();
  const store = useStore<RootState>();
  const reduxLoggingEnabled = useAppSelector(
    (rs) => rs.status.reduxLoggingEnabled
  );

  const onReload = () => {
    window.location.reload();
  };

  const onReloadLocales = () => {
    dispatch(actions.reloadLocales({}));
  };

  const onViewAppState = () => {
    dispatch(
      actions.openModal(
        modals.exploreJson.make({
          wind: "root",
          title: "Redux app state",
          widgetParams: {
            data: store.getState(),
          },
          fullscreen: true,
        })
      )
    );
  };

  const onGPUFeatureStatus = async () => {
    const data = await electron.getGPUFeatureStatus();
    dispatch(
      actions.openModal(
        modals.exploreJson.make({
          wind: "root",
          title: "GPU feature status",
          widgetParams: {
            data,
          },
        })
      )
    );
  };

  const onBadButlerdCall = () => {
    const FakeRequest = butlerd.createRequest<{}, {}>(
      "This.Is.Definitely.Not.A.Butlerd.Method"
    );

    doAsync(async () => {
      let e: Error | undefined;
      try {
        await rcall(FakeRequest, {});
      } catch (ee) {
        e = asError(ee);
      }

      dispatch(
        actions.openModal(
          modals.showError.make({
            wind: "root",
            title: "test butlerd internal error",
            message: "This is a test butlerd error",
            detail: "It's fun to snoop!",
            widgetParams: {
              rawError: e,
              log: "no log",
            },
            buttons: [
              {
                label: ["prompt.action.continue"],
              },
            ],
          })
        )
      );
    });
  };

  const onDoubleTwice = () => {
    doAsync(async () => {
      // investigate
      await rcall(messages.TestDoubleTwice, { number: 7 }, [
        onRequest(messages.TestDouble.__method, async ({ number }) => {
          return { number: number * 2 };
        }),
      ]);
    });
  };

  const onExpireAll = () => {
    doAsync(async () => {
      await rcall(messages.FetchExpireAll, {});
    });
  };

  const onOpenCrashy = () => {
    dispatch(actions.navigate({ wind: "root", url: "itch://crashy" }));
    dispatch(actions.closeModal({ wind: ambientWind(), id: modal.id }));
  };

  const onSimulateLaunchCrash = () => {
    doAsync(async () => {
      const logger = recordingLogger(rendererLogger, "secret.launch");
      let err: Error;
      try {
        logger.info("Preparing to launch game (debug simulation)");
        logger.info("Resolving executable path");
        logger.warn("Executable is present but test mode will force a crash");
        throw new Error(
          "Simulated launch failure: process crashed before first frame"
        );
      } catch (e) {
        err = asError(e);
      }

      dispatch(
        actions.openModal(
          modals.showError.make({
            wind: "root",
            title: "test launch crash",
            message: "This is a simulated launch crash for debug testing",
            detail: "Use this to verify error dialog log rendering",
            widgetParams: {
              rawError: err,
              log: logger.getLog(),
              forceDetails: true,
            },
            buttons: [
              {
                label: ["prompt.action.continue"],
              },
            ],
          })
        )
      );
    });
  };

  const onViewChangelog = () => {
    dispatch(
      actions.openModal(
        modals.viewChangelog.make({
          wind: "root",
          title: "Changelog",
          widgetParams: {},
        })
      )
    );
  };

  const onRestartButler = () => {
    const butlerState = store.getState().broth.packages["butler"];
    if (!butlerState.version || !butlerState.versionPrefix) {
      return;
    }
    dispatch(
      actions.packageGotVersionPrefix({
        name: "butler",
        version: butlerState.version,
        versionPrefix: butlerState.versionPrefix,
      })
    );
    dispatch(actions.closeModal({ wind: ambientWind(), id: modal.id }));
    dispatch(actions.statusMessage({ message: "Butler restarted!" }));
  };

  const toggleReduxLogging = () => {
    const enabled = !reduxLoggingEnabled;
    dispatch(
      actions.setReduxLoggingEnabled({
        enabled,
      })
    );

    if (enabled) {
      dispatch(actions.openDevTools({ wind: "root" }));
    }
  };

  return (
    <ModalWidgetDiv>
      <ControlsDiv>
        <label className="control">
          <Checkbox
            checked={reduxLoggingEnabled}
            onChange={toggleReduxLogging}
          />
          <span>Enable redux logging</span>
        </label>
        <Button
          className="control"
          primary={true}
          icon="repeat"
          onClick={onReload}
          label="Reload entire page"
        />
        <Button
          className="control"
          primary={true}
          icon="earth"
          onClick={onReloadLocales}
          label="Reload locales"
        />
        <Button
          className="control"
          primary={true}
          icon="bug"
          onClick={onViewAppState}
          label="View app state"
        />
        <Button
          className="control"
          primary={true}
          icon="palette"
          onClick={onGPUFeatureStatus}
          label="View GPU feature status"
        />
        <Button
          className="control"
          primary={true}
          icon="bug"
          onClick={onBadButlerdCall}
          label="Call non-existent butlerd endpoint"
        />
        <Button
          className="control"
          primary={true}
          icon="leaf"
          onClick={onDoubleTwice}
          label="Double twice"
        />
        <Button
          className="control"
          primary={true}
          icon="close"
          onClick={onExpireAll}
          label="Expire all data in local database"
        />
        <Button
          className="control"
          primary={true}
          icon="bug"
          onClick={onOpenCrashy}
          label="Open crashy tab"
        />
        <Button
          className="control"
          primary={true}
          icon="bug"
          onClick={onSimulateLaunchCrash}
          label="Simulate launch crash"
        />
        <Button
          className="control"
          primary={true}
          icon="checkbox-checked"
          onClick={onRestartButler}
          label="Force butlerd restart"
        />
        <Button
          className="control"
          primary={true}
          icon="history"
          onClick={onViewChangelog}
          label="View changelog"
        />
      </ControlsDiv>
    </ModalWidgetDiv>
  );
};

export default SecretSettings;
