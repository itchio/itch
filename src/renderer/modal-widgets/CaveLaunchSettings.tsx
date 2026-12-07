import React, { useEffect, useRef, useState } from "react";
import { useIntl } from "react-intl";

import * as messages from "common/butlerd/messages";
import { getErrorMessage } from "common/butlerd/errors";
import {
  CaveSettings,
  LaunchTarget,
  SandboxType,
} from "common/butlerd/messages";
import { LocalizedString } from "common/types";
import {
  launchTargetDisplayName,
  launchTargetKey,
  normalizeTargetPath,
  parseSandboxAllowEnv,
} from "common/util/launch-settings";
import { rcall } from "renderer/butlerd/rcall";
import { doAsync } from "renderer/helpers/doAsync";
import SimpleSelect, { BaseOptionType } from "renderer/basics/SimpleSelect";
import Input from "renderer/basics/Input";
import { OptionComponentProps } from "renderer/basics/SimpleSelect/DefaultOptionComponent";
import { useAppSelector } from "renderer/hooks/redux";
import { T, TString } from "renderer/t";
import { rendererLogger } from "renderer/logger";
import classNames from "classnames";
import shared from "renderer/shared.module.css";
import styles from "./CaveLaunchSettings.module.css";

const logger = rendererLogger.childWithName("cave-launch-settings");

interface TargetOption extends BaseOptionType {
  detail?: LocalizedString;
}

const TargetOptionComponent = React.memo(
  ({ option }: OptionComponentProps<TargetOption>) => (
    <div className={styles.targetOption}>
      <span className={shared.singleLine}>{T(option.label)}</span>
      {option.detail ? (
        <span className={classNames(shared.singleLine, styles.targetDetail)}>
          {T(option.detail)}
        </span>
      ) : null}
    </div>
  )
);

type TriState = "inherit" | "on" | "off";

function toTriState(value: boolean | undefined): TriState {
  if (value === undefined) {
    return "inherit";
  }
  return value ? "on" : "off";
}

function fromTriState(value: TriState): boolean | undefined {
  if (value === "inherit") {
    return undefined;
  }
  return value === "on";
}

const INHERIT = "inherit";

// launch targets are free-form names and paths, so the "no preference"
// option needs a value outside that namespace
const NO_TARGET = null;

const enableOptions = triStateOptions(
  "manage_cave.launch_settings.sandbox.enabled",
  "manage_cave.launch_settings.sandbox.disabled"
);
const networkOptions = triStateOptions(
  "manage_cave.launch_settings.network.allowed",
  "manage_cave.launch_settings.network.blocked"
);
const sandboxTypeOptions: BaseOptionType[] = [
  { label: ["manage_cave.launch_settings.use_default"], value: INHERIT },
  {
    label: ["preferences.security.sandbox.type.auto"],
    value: SandboxType.Auto,
  },
  { label: "Bubblewrap", value: SandboxType.Bubblewrap },
  { label: "Firejail", value: SandboxType.Firejail },
];

function triStateOptions(onLabel: string, offLabel: string): BaseOptionType[] {
  return [
    { label: ["manage_cave.launch_settings.use_default"], value: INHERIT },
    { label: [onLabel], value: "on" },
    { label: [offLabel], value: "off" },
  ];
}

const fieldId = (caveId: string, name: string) => `cave-${caveId}-${name}`;
const hintId = (caveId: string, name: string) =>
  `${fieldId(caveId, name)}-hint`;

const sameNames = (a: string[], b: string[]) =>
  a.length === b.length && a.every((name, i) => name === b[i]);

type Save = (patch: Partial<CaveSettings>) => void;

interface SaveFailure {
  message: string;
  /** the launch options were part of the failed save, so it shows there */
  commandTemplate: boolean;
}

interface TargetSelectProps {
  caveId: string;
  settings: CaveSettings;
  /** null until Launch.GetTargets answers */
  targets: LaunchTarget[] | null;
  targetsLoading: boolean;
  save: Save;
}

const TargetSelect = ({
  caveId,
  settings,
  targets,
  targetsLoading,
  save,
}: TargetSelectProps) => {
  const labelId = fieldId(caveId, "launch-target");
  const saved = settings.launchTarget || NO_TARGET;

  const options: TargetOption[] = [
    { label: ["manage_cave.launch_settings.use_default"], value: NO_TARGET },
  ];
  const keys = new Set<string>();
  for (const target of targets ?? []) {
    const { action } = target;
    if (!action.path) {
      continue;
    }
    const key = launchTargetKey(action);
    keys.add(key);
    const path = normalizeTargetPath(action.path);
    // an older butler sends no runners
    const runner = target.runners?.[0];
    const detail = runner
      ? [
          "manage_cave.launch_settings.launch_target.detail_runner",
          { path, name: runner.name },
        ]
      : path;
    options.push({
      label: [
        `action.name.${action.name}`,
        { defaultValue: launchTargetDisplayName(action) },
      ],
      value: key,
      detail,
    });
  }

  const stale = saved !== NO_TARGET && targets !== null && !keys.has(saved);
  if (saved !== NO_TARGET && !keys.has(saved)) {
    options.push({
      label: saved,
      value: saved,
      detail: stale
        ? ["manage_cave.launch_settings.launch_target.not_found"]
        : undefined,
    });
  }

  const onChange = (option: BaseOptionType) => {
    save({
      launchTarget: option.value === NO_TARGET ? undefined : option.value,
    });
  };

  return (
    <div className={styles.stackedRow}>
      <div className={styles.rowLabel}>
        <div className={styles.label} id={labelId}>
          {T(["manage_cave.launch_settings.launch_target"])}
        </div>
        <div className={styles.hint}>
          {T(["manage_cave.launch_settings.launch_target.hint"])}
        </div>
      </div>
      <div className={styles.control}>
        <SimpleSelect
          className={classNames(
            styles.select,
            saved === NO_TARGET && styles.isDefault
          )}
          ariaLabelledBy={labelId}
          options={options}
          value={options.find((o) => o.value === saved)}
          onChange={onChange}
          isLoading={targetsLoading}
          OptionComponent={TargetOptionComponent}
        />
      </div>
      {stale ? (
        <div className={classNames(styles.note, styles.stale)}>
          {T(["manage_cave.launch_settings.launch_target.stale"])}
        </div>
      ) : null}
    </div>
  );
};

interface SelectRowProps {
  labelId: string;
  label: string[];
  options: BaseOptionType[];
  value: any;
  onChange: (option: BaseOptionType) => void;
}

const SelectRow = ({
  labelId,
  label,
  options,
  value,
  onChange,
}: SelectRowProps) => (
  <div className={styles.row}>
    <div className={styles.rowLabel}>
      <div className={styles.label} id={labelId}>
        {T(label)}
      </div>
    </div>
    <div className={styles.control}>
      <SimpleSelect
        ariaLabelledBy={labelId}
        className={classNames(
          styles.select,
          value === INHERIT && styles.isDefault
        )}
        options={options}
        value={options.find((o) => o.value === value)}
        onChange={onChange}
      />
    </div>
  </div>
);

interface SandboxRowsProps {
  caveId: string;
  settings: CaveSettings;
  allowEnvText: string;
  onAllowEnvChange: (text: string) => void;
  save: Save;
}

const SandboxRows = ({
  caveId,
  settings,
  allowEnvText,
  onAllowEnvChange,
  save,
}: SandboxRowsProps) => {
  const intl = useIntl();
  const linux = useAppSelector((rs) => rs.system.linux);
  const isolateApps = useAppSelector((rs) => rs.preferences.isolateApps);
  // what will actually happen at launch, unless the game's manifest opts in
  const sandboxExpected = settings.sandbox ?? isolateApps;

  // stored as noNetwork, shown as network access: flip for display
  const networkValue = toTriState(
    settings.sandboxNoNetwork === undefined
      ? undefined
      : !settings.sandboxNoNetwork
  );

  const onNetworkChange = (option: BaseOptionType) => {
    const network = fromTriState(option.value);
    save({ sandboxNoNetwork: network === undefined ? undefined : !network });
  };

  const onAllowEnvCommit = () => {
    const allowEnv = parseSandboxAllowEnv(allowEnvText);
    if (sameNames(allowEnv, settings.sandboxAllowEnv ?? [])) {
      return;
    }
    save({ sandboxAllowEnv: allowEnv.length > 0 ? allowEnv : undefined });
  };

  return (
    <>
      <SelectRow
        labelId={fieldId(caveId, "sandbox-enable")}
        label={["preferences.security.sandbox.title"]}
        options={enableOptions}
        value={toTriState(settings.sandbox)}
        onChange={(option) => save({ sandbox: fromTriState(option.value) })}
      />
      {linux ? (
        <>
          {sandboxExpected ? null : (
            <div className={styles.note}>
              {T([
                settings.sandbox === false
                  ? "manage_cave.launch_settings.sandbox.off"
                  : "manage_cave.launch_settings.sandbox.inactive",
              ])}
            </div>
          )}
          <div
            className={classNames(
              styles.sandboxOnly,
              !sandboxExpected && styles.inactive
            )}
          >
            <SelectRow
              labelId={fieldId(caveId, "sandbox-type")}
              label={["preferences.security.sandbox.type.label"]}
              options={sandboxTypeOptions}
              value={settings.sandboxType ?? INHERIT}
              onChange={(option) =>
                save({
                  sandboxType:
                    option.value === INHERIT
                      ? undefined
                      : (option.value as SandboxType),
                })
              }
            />
            <SelectRow
              labelId={fieldId(caveId, "sandbox-network")}
              label={["manage_cave.launch_settings.network.label"]}
              options={networkOptions}
              value={networkValue}
              onChange={onNetworkChange}
            />
            <div className={styles.row}>
              <div className={styles.rowLabel}>
                <label
                  className={styles.label}
                  htmlFor={fieldId(caveId, "allow-env")}
                >
                  {T(["manage_cave.launch_settings.allow_env.label"])}
                </label>
                <div className={styles.hint} id={hintId(caveId, "allow-env")}>
                  {T(["manage_cave.launch_settings.allow_env.hint"])}
                </div>
              </div>
              <div className={styles.control}>
                <Input
                  className={styles.input}
                  type="text"
                  id={fieldId(caveId, "allow-env")}
                  aria-describedby={hintId(caveId, "allow-env")}
                  value={allowEnvText}
                  placeholder={TString(intl, [
                    "manage_cave.launch_settings.allow_env.placeholder",
                  ])}
                  onChange={(e) => onAllowEnvChange(e.currentTarget.value)}
                  onBlur={onAllowEnvCommit}
                />
              </div>
            </div>
          </div>
        </>
      ) : null}
    </>
  );
};

interface Props {
  caveId: string;
}

const CaveLaunchSettings = ({ caveId }: Props) => {
  const intl = useIntl();
  const [settings, setSettings] = useState<CaveSettings | null>(null);
  const [targets, setTargets] = useState<LaunchTarget[] | null>(null);
  const [targetsLoading, setTargetsLoading] = useState(true);
  const [commandTemplateText, setCommandTemplateText] = useState("");
  const [allowEnvText, setAllowEnvText] = useState("");
  const [saveError, setSaveError] = useState<SaveFailure | null>(null);

  // the settings as of the last save, which can be ahead of the render
  // when two saves start back to back
  const latestSettings = useRef<CaveSettings | null>(null);
  const applySettings = (settings: CaveSettings) => {
    latestSettings.current = settings;
    setSettings(settings);
  };
  // the last settings butler confirmed, to go back to when a save fails
  const savedSettings = useRef<CaveSettings | null>(null);
  const sending = useRef(false);

  useEffect(() => {
    let unmounted = false;
    doAsync(async () => {
      try {
        const { settings } = await rcall(messages.CavesGetSettings, { caveId });
        if (unmounted) {
          return;
        }
        applySettings(settings);
        savedSettings.current = settings;
        setCommandTemplateText(settings.commandTemplate || "");
        setAllowEnvText((settings.sandboxAllowEnv || []).join(", "));
      } catch (e) {
        // nothing is shown without settings, so don't scan for targets
        logger.error(`could not fetch cave settings: ${e}`);
        return;
      }

      // scans the install folder, so it comes after the settings are shown
      try {
        const { targets } = await rcall(messages.LaunchGetTargets, { caveId });
        if (unmounted) {
          return;
        }
        setTargets(targets ?? []);
      } catch (e) {
        logger.error(`could not fetch launch targets: ${e}`);
      }
      setTargetsLoading(false);
    });
    return () => {
      unmounted = true;
    };
  }, []);

  if (!settings) {
    return null;
  }

  // Sends the latest settings until butler has them. One request at a
  // time: Caves.SetSettings replaces the whole object, so only the newest
  // ever needs sending and it must not be overtaken by an older one
  const flush = async () => {
    if (sending.current) {
      return;
    }
    sending.current = true;
    while (latestSettings.current !== savedSettings.current) {
      const settings = latestSettings.current!;
      const saved = savedSettings.current!;
      try {
        await rcall(messages.CavesSetSettings, { caveId, settings });
        savedSettings.current = settings;
      } catch (e) {
        logger.error(`could not save cave settings: ${e}`);
        if (latestSettings.current !== settings) {
          // something newer is waiting, its result is the one that counts
          continue;
        }
        applySettings(saved);
        // put the text back too, unless it has been edited since
        setAllowEnvText((text) =>
          sameNames(parseSandboxAllowEnv(text), settings.sandboxAllowEnv ?? [])
            ? (saved.sandboxAllowEnv || []).join(", ")
            : text
        );
        setSaveError({
          message: getErrorMessage(e),
          commandTemplate: settings.commandTemplate !== saved.commandTemplate,
        });
      }
    }
    sending.current = false;
  };

  const save = (patch: Partial<CaveSettings>) => {
    if (!latestSettings.current) {
      return;
    }
    applySettings({ ...latestSettings.current, ...patch });
    // a launch options error stays until that field is edited or saved
    setSaveError((error) =>
      error?.commandTemplate && !("commandTemplate" in patch) ? error : null
    );
    flush();
  };

  const commandError = saveError?.commandTemplate ? saveError : null;
  const otherError = saveError && !saveError.commandTemplate ? saveError : null;

  const onCommandTemplateChange = (
    e: React.ChangeEvent<HTMLTextAreaElement>
  ) => {
    setCommandTemplateText(e.currentTarget.value);
    if (commandError) {
      setSaveError(null);
    }
  };

  const onAllowEnvChange = (text: string) => {
    setAllowEnvText(text);
    if (otherError) {
      setSaveError(null);
    }
  };

  const onCommandTemplateCommit = () => {
    const commandTemplate = commandTemplateText.trim();
    setCommandTemplateText(commandTemplate);
    if (commandTemplate === (latestSettings.current?.commandTemplate || "")) {
      return;
    }
    save({ commandTemplate: commandTemplate || undefined });
  };

  return (
    <div className={styles.launchSettings}>
      <div className={styles.heading}>{T(["manage_cave.launch_settings"])}</div>

      {otherError ? (
        <div className={classNames(styles.error, styles.general)} role="alert">
          {otherError.message}
        </div>
      ) : null}

      <TargetSelect
        caveId={caveId}
        settings={settings}
        targets={targets}
        targetsLoading={targetsLoading}
        save={save}
      />

      <div className={styles.stackedRow}>
        <div className={styles.rowLabel}>
          <label
            className={styles.label}
            htmlFor={fieldId(caveId, "command-template")}
          >
            {T(["manage_cave.launch_settings.command_template"])}
          </label>
          <div className={styles.hint} id={hintId(caveId, "command-template")}>
            {T(["manage_cave.launch_settings.command_template.hint"])}
          </div>
          <div
            className={classNames(styles.hint, styles.advanced)}
            id={hintId(caveId, "command-template-advanced")}
          >
            {T(["manage_cave.launch_settings.command_template.hint_advanced"])}
          </div>
        </div>
        <textarea
          className={styles.command}
          id={fieldId(caveId, "command-template")}
          aria-describedby={[
            hintId(caveId, "command-template"),
            hintId(caveId, "command-template-advanced"),
            ...(commandError ? [fieldId(caveId, "save-error")] : []),
          ].join(" ")}
          aria-invalid={commandError ? true : undefined}
          value={commandTemplateText}
          placeholder={TString(intl, [
            "manage_cave.launch_settings.command_template.placeholder",
          ])}
          spellCheck={false}
          onChange={onCommandTemplateChange}
          onBlur={onCommandTemplateCommit}
        />
        {commandError ? (
          <div
            className={styles.error}
            id={fieldId(caveId, "save-error")}
            role="alert"
          >
            {commandError.message}
          </div>
        ) : null}
      </div>

      <div className={styles.group}>
        <div className={styles.groupHeader}>
          <div className={styles.groupIcon} aria-hidden="true">
            <span className="icon icon-security" />
          </div>
          <div className={styles.groupTitle}>
            <div className={styles.label}>
              {T(["manage_cave.launch_settings.sandbox"])}
            </div>
          </div>
        </div>
        <div className={styles.groupRows}>
          <SandboxRows
            caveId={caveId}
            settings={settings}
            allowEnvText={allowEnvText}
            onAllowEnvChange={onAllowEnvChange}
            save={save}
          />
        </div>
      </div>
    </div>
  );
};

export default CaveLaunchSettings;
