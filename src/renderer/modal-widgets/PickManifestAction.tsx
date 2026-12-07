import React, { useState } from "react";
import classNames from "classnames";
import { actions } from "common/actions";
import defaultManifestIcons from "common/constants/default-manifest-icons";
import {
  Action,
  Flavor,
  LaunchStrategy,
  LaunchTarget,
  Platform,
} from "common/butlerd/messages";
import { fileSize } from "common/format/filesize";
import { ModalWidgetProps } from "common/modals";
import {
  PickManifestActionParams,
  PickManifestActionResponse,
} from "common/modals/types";
import {
  launchTargetDisplayName,
  normalizeTargetPath,
} from "common/util/launch-settings";
import { ambientWind } from "common/util/navigation";
import Button from "renderer/basics/Button";
import Checkbox from "renderer/basics/Checkbox";
import Cover from "renderer/basics/Cover";
import Icon from "renderer/basics/Icon";
import { ModalButtons, ModalButtonSpacer } from "renderer/basics/modal-styles";
import { useAppDispatch } from "renderer/hooks/redux";
import modals from "renderer/modals";
import { T, TString } from "renderer/t";
import { useIntl } from "react-intl";
import shared from "renderer/shared.module.css";
import styles from "./PickManifestAction.module.css";

// implicit targets are told apart by what kind of file they are, so their
// icon says the platform. anything else runnable falls back to play.
const flavorIcons: { [key: string]: string } = {
  [Flavor.NativeLinux]: "tux",
  [Flavor.NativeWindows]: "windows8",
  [Flavor.NativeMacos]: "apple",
  [Flavor.AppMacos]: "apple",
  [Flavor.HTML]: "html5",
};

// flavors that run on one OS. payloads (ROMs, .love, carts) don't, so the
// host platform butler scanned for says nothing about them
const flavorPlatforms: { [key: string]: Platform } = {
  [Flavor.NativeLinux]: Platform.Linux,
  [Flavor.NativeWindows]: Platform.Windows,
  [Flavor.NativeMacos]: Platform.OSX,
  [Flavor.AppMacos]: Platform.OSX,
  [Flavor.ScriptWindows]: Platform.Windows,
  [Flavor.MSI]: Platform.Windows,
};

// butler has no launcher for most payloads and opens their folder instead
function opensFolder(action: Action, target: LaunchTarget | null): boolean {
  return (
    target?.strategy.strategy === LaunchStrategy.Shell && action.path !== "."
  );
}

function targetIcon(action: Action, target: LaunchTarget | null): string {
  if (action.icon) {
    return action.icon;
  }
  if (defaultManifestIcons[action.name]) {
    return defaultManifestIcons[action.name];
  }
  if (opensFolder(action, target)) {
    return "folder-open";
  }
  const flavor = target?.strategy.candidate?.flavor;
  if (flavor && flavorIcons[flavor]) {
    return flavorIcons[flavor];
  }
  return "play2";
}

const platformLabels: { [key: string]: string } = {
  [Platform.Linux]: "prompt.manifest_action.platform.linux",
  [Platform.Windows]: "prompt.manifest_action.platform.windows",
  [Platform.OSX]: "prompt.manifest_action.platform.osx",
};

interface TargetProps {
  action: Action;
  /** null when butler sent no target for this action */
  target: LaunchTarget | null;
  radioName: string;
  selected: boolean;
  onSelect: () => void;
  onPick: () => void;
}

const Target = ({
  action,
  target,
  radioName,
  selected,
  onSelect,
  onPick,
}: TargetProps) => {
  const detail: JSX.Element[] = [];
  if (action.path && action.path !== ".") {
    detail.push(<span key="path">{normalizeTargetPath(action.path)}</span>);
  }
  const size = target?.strategy.candidate?.size;
  if (size) {
    detail.push(<span key="size">{fileSize(size)}</span>);
  }
  // an older butler sends no runners
  const runner = target?.runners?.[0];
  const flavor = target?.strategy.candidate?.flavor;
  const platform = runner?.platform ?? (flavor && flavorPlatforms[flavor]);
  if (platform && platformLabels[platform]) {
    detail.push(<span key="platform">{T([platformLabels[platform]])}</span>);
  }
  if (runner) {
    detail.push(
      <span key="runner">
        {T(["prompt.manifest_action.via_runner", { name: runner.name }])}
      </span>
    );
  }
  if (opensFolder(action, target)) {
    detail.push(
      <span key="folder">{T(["prompt.manifest_action.opens_folder"])}</span>
    );
  }

  return (
    <label
      className={classNames(styles.target, selected && styles.selected)}
      onDoubleClick={onPick}
    >
      <input
        type="radio"
        name={radioName}
        checked={selected}
        onChange={onSelect}
      />
      <span className={styles.radio} aria-hidden />
      <Icon className={styles.targetIcon} icon={targetIcon(action, target)} />
      <div className={styles.targetText}>
        <div className={classNames(shared.singleLine, styles.name)}>
          {T([
            `action.name.${action.name}`,
            { defaultValue: launchTargetDisplayName(action) },
          ])}
        </div>
        {detail.length > 0 ? (
          <div className={classNames(shared.singleLine, styles.detail)}>
            {detail.map((part, i) => (
              <React.Fragment key={i}>
                {i > 0 ? " · " : null}
                {part}
              </React.Fragment>
            ))}
          </div>
        ) : null}
      </div>
    </label>
  );
};

type Props = ModalWidgetProps<
  PickManifestActionParams,
  PickManifestActionResponse
>;

const PickManifestAction = ({ modal }: Props) => {
  const dispatch = useAppDispatch();
  const intl = useIntl();
  const [selected, setSelected] = useState(0);
  const [remember, setRemember] = useState(false);

  const { actions: manifestActions, targets, game } = modal.widgetParams;
  const idPrefix = `pick-manifest-action-${modal.id}`;

  const pick = (index: number) => {
    dispatch(
      actions.closeModal({
        wind: ambientWind(),
        id: modal.id,
        action: modals.pickManifestAction.action({ index, remember }),
      })
    );
  };

  return (
    <div className={styles.picker}>
      <div className={styles.body}>
        <div className={styles.cover}>
          <Cover
            hover={false}
            gameId={game.id}
            coverUrl={game.coverUrl}
            stillCoverUrl={game.stillCoverUrl}
          />
        </div>
        <div className={styles.targetsColumn}>
          <div
            className={styles.targets}
            role="radiogroup"
            aria-label={TString(intl, [
              "manage_cave.launch_settings.launch_target",
            ])}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                pick(selected);
              }
            }}
          >
            {manifestActions.map((action, index) => (
              <Target
                key={index}
                action={action}
                target={targets?.[index] ?? null}
                radioName={`${idPrefix}-target`}
                selected={index === selected}
                onSelect={() => setSelected(index)}
                onPick={() => pick(index)}
              />
            ))}
          </div>
          <label className={styles.remember} htmlFor={`${idPrefix}-remember`}>
            <Checkbox
              id={`${idPrefix}-remember`}
              checked={remember}
              onChange={(e) => setRemember(e.currentTarget.checked)}
            />
            {T(["prompt.manifest_action.remember"])}
          </label>
          <div className={styles.rememberHint}>
            {T(["prompt.manifest_action.remember_hint"])}
          </div>
        </div>
      </div>
      <ModalButtons>
        <Button
          onClick={() =>
            dispatch(actions.closeModal({ wind: ambientWind(), id: modal.id }))
          }
        >
          {T(["prompt.action.cancel"])}
        </Button>
        <ModalButtonSpacer />
        <Button
          primary
          icon="play2"
          className="pick-manifest-action-launch"
          onClick={() => pick(selected)}
        >
          {T(["grid.item.launch"])}
        </Button>
      </ModalButtons>
    </div>
  );
};

export default PickManifestAction;
