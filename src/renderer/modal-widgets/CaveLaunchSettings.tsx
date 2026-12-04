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
import { OptionComponentProps } from "renderer/basics/SimpleSelect/DefaultOptionComponent";
import { useAppSelector } from "renderer/hooks/redux";
import styled, { singleLine } from "renderer/styles";
import { T, TString } from "renderer/t";
import { rendererLogger } from "renderer/logger";

const logger = rendererLogger.childWithName("cave-launch-settings");

const LaunchSettingsDiv = styled.div`
  width: 100%;
`;

const SectionHeading = styled.div`
  font-size: ${(props) => props.theme.fontSizes.smaller};
  font-weight: bold;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: ${(props) => props.theme.secondaryText};
  margin-bottom: 12px;
`;

const Group = styled.div`
  border: 1px solid rgba(255, 255, 255, 0.07);
  border-radius: ${(props) => props.theme.borderRadii.explanation};
  background: rgba(255, 255, 255, 0.012);
`;

/* rounds its own corners rather than letting the group clip them with
   overflow:hidden — that would also clip the focus outline and the select
   menus, which can overhang the group's bottom edge */
const GroupHeader = styled.div`
  width: 100%;
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 11px 13px;
  background: ${(props) => props.theme.itemBackground};
  border-radius: 3px 3px 0 0;
  color: ${(props) => props.theme.baseText};
`;

const GroupIcon = styled.div`
  flex-shrink: 0;
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.05);
  color: ${(props) => props.theme.secondaryText};
`;

const GroupTitle = styled.div`
  flex: 1;
  min-width: 0;
`;

/* the app's reset leaves line-height at 1, which sits the hint's ascenders
   right on the label's descenders — these need actual leading */
const Label = styled.div`
  font-weight: bold;
  font-size: ${(props) => props.theme.fontSizes.smaller};
  line-height: 1.35;
  color: ${(props) => props.theme.baseText};
`;

const Hint = styled.div`
  color: ${(props) => props.theme.secondaryText};
  font-size: ${(props) => props.theme.fontSizes.small};
  line-height: 1.35;
  margin-top: 3px;
`;

const SettingRow = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 12px 0;
  border-top: 1px solid rgba(255, 255, 255, 0.05);
`;

const GroupRows = styled.div`
  padding: 2px 13px 10px;

  /* the rules separate one row from the next — the first row is bounded by the
     group header, not by another row, so it doesn't get one. direct children
     only: rows nested in SandboxOnly still need their top rule */
  > ${SettingRow}:first-child {
    border-top: none;
  }
`;

/* dimmed, not disabled, when no sandbox is expected: these still take effect if
   the game's own manifest opts into a sandbox, and dimming keeps them
   focusable and pre-configurable in a way `disabled` would not */
const SandboxOnly = styled.div`
  &.inactive {
    opacity: 0.55;
  }
`;

const InactiveNote = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 7px;
  padding: 10px 0 2px;

  color: ${(props) => props.theme.secondaryText};
  font-size: ${(props) => props.theme.fontSizes.small};
  line-height: 1.35;
`;

const SettingLabel = styled.div`
  flex: 1;
  min-width: 0;
`;

const SettingControl = styled.div`
  flex-shrink: 0;
  width: 230px;
`;

/* a "Default" value is an inherited one, not a chosen one: it reads as
   secondary text so overridden rows stand out at a glance */
const SettingSelect = styled(SimpleSelect)`
  width: 100%;

  button[role="combobox"] {
    height: 44px;
  }

  &.is-default {
    color: ${(props) => props.theme.secondaryText};
  }
`;

const SettingInput = styled.input`
  &&& {
    width: 100%;
    height: 44px;
    margin: 0;
    padding: 8px 10px;
  }

  background: #0d0d0d;
  border: 1px solid ${(props) => props.theme.inputBorder};
  border-radius: 3px;
  box-shadow: inset 0 1px 3px #000;
  color: ${(props) => props.theme.inputText};
  font-family: monospace;
  font-size: 13px;
  transition: border-color 0.4s ease, box-shadow 0.4s ease;

  &::placeholder {
    color: ${(props) => props.theme.inputPlaceholder};
    opacity: 0.7;
  }

  &:hover {
    border-color: ${(props) => props.theme.inputBorderFocused};
  }

  &:focus {
    outline: none;
    border-color: ${(props) => props.theme.inputBorderFocused};
    box-shadow: inset 0 1px 3px #000,
      0 0 8px ${(props) => props.theme.inputBoxShadow};
  }
`;

const StandaloneRow = styled(SettingRow)`
  padding: 14px 13px;
  margin-top: 8px;
  border: 1px solid rgba(255, 255, 255, 0.07);
  border-radius: ${(props) => props.theme.borderRadii.explanation};
  background: rgba(255, 255, 255, 0.012);
`;

const CommandRow = styled(StandaloneRow)`
  flex-direction: column;
  align-items: stretch;
  gap: 10px;
  margin-top: 0;
  margin-bottom: 8px;
`;

/* target names and paths run long, so the select gets the full width and
   its popup is capped at the control instead of spilling out of the modal */
const TargetRow = styled(StandaloneRow)`
  flex-direction: column;
  align-items: stretch;
  gap: 10px;
  margin-top: 0;
  margin-bottom: 8px;

  ${SettingControl} {
    width: 100%;
  }

  [role="listbox"] {
    width: 100%;
    max-width: 100%;
  }
`;

const StaleNote = styled(InactiveNote)`
  width: 100%;
  padding-bottom: 0;
`;

const TargetOptionDiv = styled.div`
  display: flex;
  flex-flow: row;
  align-items: baseline;
  gap: 8px;
  min-width: 0;

  > span {
    ${singleLine};
  }

  .detail {
    flex-shrink: 10;
    color: ${(props) => props.theme.secondaryText};
    font-size: ${(props) => props.theme.fontSizes.small};
  }
`;

interface TargetOption extends BaseOptionType {
  detail?: LocalizedString;
}

const TargetOptionComponent = React.memo(
  ({ option }: OptionComponentProps<TargetOption>) => (
    <TargetOptionDiv>
      <span>{T(option.label)}</span>
      {option.detail ? (
        <span className="detail">{T(option.detail)}</span>
      ) : null}
    </TargetOptionDiv>
  )
);

const CommandInput = styled.textarea`
  &&& {
    width: 100%;
    min-height: 76px;
    margin: 0;
    padding: 9px 10px;
    resize: vertical;
  }

  background: #0d0d0d;
  border: 1px solid ${(props) => props.theme.inputBorder};
  border-radius: 3px;
  box-shadow: inset 0 1px 3px #000;
  color: ${(props) => props.theme.inputText};
  font-family: monospace;
  font-size: 13px;
  line-height: 1.4;
  transition: border-color 0.4s ease, box-shadow 0.4s ease;

  &::placeholder {
    color: ${(props) => props.theme.inputPlaceholder};
    opacity: 0.7;
  }

  &:hover {
    border-color: ${(props) => props.theme.inputBorderFocused};
  }

  &:focus {
    outline: none;
    border-color: ${(props) => props.theme.inputBorderFocused};
    box-shadow: inset 0 1px 3px #000,
      0 0 8px ${(props) => props.theme.inputBoxShadow};
  }
`;

/* the %command% escape hatch is the minority case: it reads a step quieter than
   the plain "pass some arguments" line above it, so nobody mistakes the token
   for required syntax */
const AdvancedHint = styled(Hint)`
  opacity: 0.75;
`;

const SaveError = styled.div`
  color: ${(props) => props.theme.error};
  font-size: ${(props) => props.theme.fontSizes.small};
  line-height: 1.35;
`;

const GeneralError = styled(SaveError)`
  margin-bottom: 12px;
`;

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
    <TargetRow>
      <SettingLabel>
        <Label id={labelId}>
          {T(["manage_cave.launch_settings.launch_target"])}
        </Label>
        <Hint>{T(["manage_cave.launch_settings.launch_target.hint"])}</Hint>
      </SettingLabel>
      <SettingControl>
        <SettingSelect
          className={saved === NO_TARGET ? "is-default" : undefined}
          ariaLabelledBy={labelId}
          options={options}
          value={options.find((o) => o.value === saved)}
          onChange={onChange}
          isLoading={targetsLoading}
          OptionComponent={TargetOptionComponent}
        />
      </SettingControl>
      {stale ? (
        <StaleNote>
          {T(["manage_cave.launch_settings.launch_target.stale"])}
        </StaleNote>
      ) : null}
    </TargetRow>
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
  <SettingRow>
    <SettingLabel>
      <Label id={labelId}>{T(label)}</Label>
    </SettingLabel>
    <SettingControl>
      <SettingSelect
        ariaLabelledBy={labelId}
        className={value === INHERIT ? "is-default" : undefined}
        options={options}
        value={options.find((o) => o.value === value)}
        onChange={onChange}
      />
    </SettingControl>
  </SettingRow>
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
            <InactiveNote>
              {T([
                settings.sandbox === false
                  ? "manage_cave.launch_settings.sandbox.off"
                  : "manage_cave.launch_settings.sandbox.inactive",
              ])}
            </InactiveNote>
          )}
          <SandboxOnly className={sandboxExpected ? undefined : "inactive"}>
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
            <SettingRow>
              <SettingLabel>
                <Label as="label" htmlFor={fieldId(caveId, "allow-env")}>
                  {T(["manage_cave.launch_settings.allow_env.label"])}
                </Label>
                <Hint id={hintId(caveId, "allow-env")}>
                  {T(["manage_cave.launch_settings.allow_env.hint"])}
                </Hint>
              </SettingLabel>
              <SettingControl>
                <SettingInput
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
              </SettingControl>
            </SettingRow>
          </SandboxOnly>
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
    <LaunchSettingsDiv>
      <SectionHeading>{T(["manage_cave.launch_settings"])}</SectionHeading>

      {otherError ? (
        <GeneralError role="alert">{otherError.message}</GeneralError>
      ) : null}

      <TargetSelect
        caveId={caveId}
        settings={settings}
        targets={targets}
        targetsLoading={targetsLoading}
        save={save}
      />

      <CommandRow>
        <SettingLabel>
          <Label as="label" htmlFor={fieldId(caveId, "command-template")}>
            {T(["manage_cave.launch_settings.command_template"])}
          </Label>
          <Hint id={hintId(caveId, "command-template")}>
            {T(["manage_cave.launch_settings.command_template.hint"])}
          </Hint>
          <AdvancedHint id={hintId(caveId, "command-template-advanced")}>
            {T(["manage_cave.launch_settings.command_template.hint_advanced"])}
          </AdvancedHint>
        </SettingLabel>
        <CommandInput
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
          <SaveError id={fieldId(caveId, "save-error")} role="alert">
            {commandError.message}
          </SaveError>
        ) : null}
      </CommandRow>

      <Group>
        <GroupHeader>
          <GroupIcon aria-hidden="true">
            <span className="icon icon-security" />
          </GroupIcon>
          <GroupTitle>
            <Label>{T(["manage_cave.launch_settings.sandbox"])}</Label>
          </GroupTitle>
        </GroupHeader>
        <GroupRows>
          <SandboxRows
            caveId={caveId}
            settings={settings}
            allowEnvText={allowEnvText}
            onAllowEnvChange={onAllowEnvChange}
            save={save}
          />
        </GroupRows>
      </Group>
    </LaunchSettingsDiv>
  );
};

export default CaveLaunchSettings;
