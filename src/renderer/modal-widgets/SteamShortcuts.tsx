import { actions } from "common/actions";
import { fileSize } from "common/format/filesize";
import { ModalWidgetProps } from "common/modals";
import {
  SteamShortcutsParams,
  SteamShortcutsResponse,
} from "common/modals/types";
import { LocalizedString } from "common/types";
import {
  SteamDirectTarget,
  SteamShortcutMode,
  SteamUserSummary,
} from "common/types/steam";
import { ambientWind } from "common/util/navigation";
import React, { useState } from "react";
import Button from "renderer/basics/Button";
import Checkbox from "renderer/basics/Checkbox";
import Icon from "renderer/basics/Icon";
import LoadingCircle from "renderer/basics/LoadingCircle";
import TimeAgo from "renderer/basics/TimeAgo";
import { useAppDispatch } from "renderer/hooks/redux";
import { ModalButtons } from "renderer/basics/modal-styles";
import Filler from "renderer/basics/Filler";
import { ModalWidgetDiv } from "renderer/modal-widgets/styles";
import { T, TString } from "renderer/t";
import { useIntl } from "react-intl";
import classNames from "classnames";
import styles from "./SteamShortcuts.module.css";

// same recipe as PushBuild ReviewPanel's ConfirmCallout
// dims the account-specific parts while another account's file loads;
// the controls disable separately so keyboard focus can't reach them
interface RowData {
  gameId: number;
  title: string;
  installed: boolean;
  inSteam: boolean;
  hasCoverArt: boolean;
  /** entry exists but its launcher fields or title need rewriting */
  needsRepair: boolean;
  /** mode of the existing Steam entry, null when not in Steam */
  steamMode: SteamShortcutMode | null;
  /**
   * command a "direct" shortcut would use: undefined while still
   * resolving, null when the game has no supported native target
   */
  directTarget: SteamDirectTarget | null | undefined;
}

interface Checked {
  [gameId: number]: boolean;
}

/** staged mode overrides; a row's default is its entry's current mode */
interface Modes {
  [gameId: number]: SteamShortcutMode;
}

/** the staged edits, relative to the entries currently in Steam */
interface Draft {
  /** identifies the entries the draft was staged against */
  baselineKey: string;
  /** the Steam account those entries belong to */
  userId: string | null;
  checked: Checked;
  modes: Modes;
  /**
   * the game the dialog was opened for is still waiting to be added: not
   * saved yet, so it follows the user to another account
   */
  initialPending: boolean;
  /** initialMode still to apply, waiting for direct targets to resolve */
  pendingInitialMode: boolean;
}

type Snapshot = SteamShortcutsParams["snapshot"];

function unquote(s: string): string {
  const m = /^"(.*)"$/.exec(s);
  return m ? m[1] : s;
}

function rowsOf(params: SteamShortcutsParams): RowData[] {
  const targets = params.directTargets;
  const byId = new Map<number, RowData>();
  for (const game of params.installedGames) {
    byId.set(game.id, {
      gameId: game.id,
      title: game.title,
      installed: true,
      inSteam: false,
      hasCoverArt: !!(game.stillCoverUrl || game.coverUrl),
      needsRepair: false,
      steamMode: null,
      directTarget: targets ? targets[game.id] ?? null : undefined,
    });
  }
  for (const entry of params.snapshot.entries) {
    const existing = byId.get(entry.gameId);
    if (existing) {
      existing.inSteam = true;
      existing.steamMode = entry.mode;
      // the snapshot can't know the game's current launch target;
      // detect a moved executable here where both sides are available
      const driftedTarget =
        entry.mode === "direct" &&
        existing.directTarget != null &&
        (unquote(entry.exe) !== existing.directTarget.path ||
          entry.launchOptions !== existing.directTarget.launchOptions);
      // missing art only counts when installed: healing it needs the
      // game's cover url
      existing.needsRepair =
        entry.needsRepair ||
        driftedTarget ||
        entry.appName !== existing.title ||
        (entry.missingArt && existing.hasCoverArt);
    } else {
      byId.set(entry.gameId, {
        gameId: entry.gameId,
        title: entry.appName,
        installed: false,
        inSteam: true,
        hasCoverArt: false,
        // itch-mode launcher fields are repairable without the game
        // installed; a direct entry's target is not
        needsRepair: entry.mode === "itch" && entry.needsRepair,
        steamMode: entry.mode,
        directTarget: null,
      });
    }
  }
  return [...byId.values()].sort((a, b) =>
    a.title.toLowerCase().localeCompare(b.title.toLowerCase())
  );
}

// changes when the entries of an account do, e.g. after a save. A switch
// to another account is told apart by Draft.userId
function baselineKeyOf(rows: RowData[]): string {
  return rows
    .map(
      (r) =>
        `${r.gameId}:${r.installed ? 1 : 0}${r.inSteam ? 1 : 0}${
          r.steamMode === "direct" ? "d" : "i"
        }`
    )
    .join(",");
}

function userLabel(user: SteamUserSummary): string {
  const name = user.personaName ?? user.accountName;
  return name ? `${name} (${user.id})` : user.id;
}

function baselineChecked(rows: RowData[]): Checked {
  const checked: Checked = {};
  for (const row of rows) {
    checked[row.gameId] = row.inSteam;
  }
  return checked;
}

function stagedMode(row: RowData, modes: Modes): SteamShortcutMode {
  return modes[row.gameId] ?? row.steamMode ?? "itch";
}

/**
 * The mode a click switches to. Direct is unavailable without a
 * resolved target; returns the current mode when there is nothing to
 * switch to.
 */
function nextMode(row: RowData, modes: Modes): SteamShortcutMode {
  if (stagedMode(row, modes) === "direct") {
    return "itch";
  }
  return row.directTarget != null ? "direct" : "itch";
}

/** a kept entry whose fields will be rewritten: repair or mode switch */
function rowWillUpdate(row: RowData, modes: Modes): boolean {
  const willSwitch =
    row.installed &&
    row.steamMode !== null &&
    stagedMode(row, modes) !== row.steamMode;
  return row.needsRepair || willSwitch;
}

function pendingChanges(rows: RowData[], checked: Checked, modes: Modes) {
  const toAdd = rows.filter((r) => !!checked[r.gameId] && !r.inSteam);
  const toRemove = rows.filter((r) => !checked[r.gameId] && r.inSteam);
  const toUpdate = rows.filter(
    (r) => !!checked[r.gameId] && r.inSteam && rowWillUpdate(r, modes)
  );
  return { toAdd, toRemove, toUpdate };
}

type Changes = ReturnType<typeof pendingChanges>;

const modeLabels: { [K in SteamShortcutMode]: string } = {
  itch: "steam.dialog.mode_itch",
  direct: "steam.dialog.mode_direct",
};

interface ModeControlProps {
  row: RowData;
  modes: Modes;
  disabled: boolean;
  onToggleMode: () => void;
}

const ModeControl = ({
  row,
  modes,
  disabled,
  onToggleMode,
}: ModeControlProps) => {
  const mode = stagedMode(row, modes);
  const stuck = nextMode(row, modes) === mode;
  // A control with nothing to switch to only renders for a direct
  // entry whose target vanished, as a disabled explanation of why it
  // will fall back to itch mode on save.
  if (stuck && !(mode === "itch" && row.steamMode === "direct")) {
    return null;
  }
  const hints: { [K in SteamShortcutMode]: LocalizedString } = {
    itch: ["steam.dialog.mode_itch_hint"],
    direct: row.directTarget?.compatTool
      ? [
          "steam.dialog.mode_direct_proton_hint",
          { tool: row.directTarget.compatTool },
        ]
      : ["steam.dialog.mode_direct_hint"],
  };
  return (
    <button
      className={styles.modeButton}
      type="button"
      disabled={disabled || stuck}
      onClick={(e) => {
        // inside the row <label>: don't toggle the checkbox
        e.preventDefault();
        e.stopPropagation();
        onToggleMode();
      }}
      data-rh={JSON.stringify(
        stuck ? ["steam.dialog.mode_direct_unavailable_hint"] : hints[mode]
      )}
      data-rh-at="top"
    >
      {T([modeLabels[mode]])}
    </button>
  );
};

interface ShortcutRowProps {
  row: RowData;
  checked: boolean;
  modes: Modes;
  disabled: boolean;
  onToggle: () => void;
  onToggleMode: () => void;
}

const ShortcutRow = ({
  row,
  checked,
  modes,
  disabled,
  onToggle,
  onToggleMode,
}: ShortcutRowProps) => {
  const willAdd = checked && !row.inSteam;
  const willRemove = !checked && row.inSteam;
  const willUpdate = checked && row.inSteam && rowWillUpdate(row, modes);
  const pending = willAdd || willRemove || willUpdate;

  let tag: JSX.Element | null = null;
  if (willAdd) {
    tag = (
      <span className={classNames(styles.tag, styles.willAdd)}>
        {T(["steam.dialog.will_add"])}
      </span>
    );
  } else if (willRemove) {
    tag = (
      <span className={classNames(styles.tag, styles.willRemove)}>
        {T(["steam.dialog.will_remove"])}
      </span>
    );
  } else if (willUpdate) {
    tag = (
      <span className={classNames(styles.tag, styles.caution)}>
        {T(["steam.dialog.will_update"])}
      </span>
    );
  } else if (row.inSteam && !row.installed) {
    tag = (
      <span className={classNames(styles.tag, styles.caution)}>
        <Icon icon="warning" />
        {T(["steam.dialog.not_installed"])}
      </span>
    );
  } else if (row.inSteam) {
    tag = <span className={styles.tag}>{T(["steam.dialog.in_steam"])}</span>;
  }

  return (
    <label
      className={classNames(
        styles.row,
        pending && styles.pending,
        willRemove && styles.removing,
        disabled && styles.disabled
      )}
    >
      <Checkbox checked={checked} disabled={disabled} onChange={onToggle} />
      <span className={styles.title}>{row.title}</span>
      {willRemove && !row.installed ? (
        <span className={styles.rowHint}>
          {T(["steam.dialog.not_installed_hint"])}
        </span>
      ) : null}
      <span className={styles.filler} />
      {row.installed && checked ? (
        <ModeControl
          row={row}
          modes={modes}
          disabled={disabled}
          onToggleMode={onToggleMode}
        />
      ) : null}
      {tag}
    </label>
  );
};

/** warns about every staged direct shortcut */
const DirectCallout = ({ staged }: { staged: RowData[] }) => {
  if (staged.length === 0) {
    return null;
  }
  // the tool every staged Windows target resolved against
  const stagedTool = staged.find((r) => r.directTarget?.compatTool)
    ?.directTarget?.compatTool;
  return (
    <div className={styles.callout}>
      <Icon icon="warning" />
      <span>
        {T(["steam.dialog.direct_warning"])}
        {stagedTool ? (
          <> {T(["steam.dialog.direct_proton_note", { tool: stagedTool }])}</>
        ) : null}
      </span>
    </div>
  );
};

interface AccountSelectProps {
  snapshot: Snapshot;
  loading: boolean;
  busy: boolean;
}

const AccountSelect = ({ snapshot, loading, busy }: AccountSelectProps) => {
  const dispatch = useAppDispatch();
  const intl = useIntl();
  if (snapshot.users.length < 2 || !snapshot.userId) {
    return null;
  }
  return (
    <div className={styles.account}>
      <Icon icon="steam" />
      <span>{T(["steam.dialog.account"])}</span>
      <span className={styles.filler} />
      {loading ? <LoadingCircle progress={-1} /> : null}
      <select
        className={styles.accountSelect}
        value={snapshot.userId}
        disabled={busy}
        onChange={(e) =>
          dispatch(
            actions.steamShortcutsSelectUser({
              userId: e.currentTarget.value,
            })
          )
        }
      >
        {snapshot.users.map((user) => (
          <option key={user.id} value={user.id}>
            {user.personaName ?? user.accountName
              ? userLabel(user)
              : `${TString(intl, ["steam.dialog.account_unknown"])} (${
                  user.id
                })`}
          </option>
        ))}
      </select>
    </div>
  );
};

const Unavailable = ({
  message,
  onClose,
}: {
  message: string[];
  onClose: () => void;
}) => (
  <>
    <div className={classNames(styles.callout, styles.error)}>
      <Icon icon="error" />
      <span>{T(message)}</span>
    </div>
    <ModalButtons>
      <Button label={T(["prompt.action.close"])} onClick={onClose} />
      <Filler />
    </ModalButtons>
  </>
);

interface ChangesStatusProps {
  saving: boolean;
  saveProgress: SteamShortcutsParams["saveProgress"];
  changes: Changes;
}

const ChangesStatus = ({
  saving,
  saveProgress,
  changes,
}: ChangesStatusProps) => {
  if (saving) {
    return (
      <span className={styles.changes}>
        {saveProgress && saveProgress.total > 0
          ? T([
              "steam.dialog.saving_progress",
              {
                completed: saveProgress.completed,
                total: saveProgress.total,
              },
            ])
          : T(["steam.dialog.saving"])}
      </span>
    );
  }

  const { toAdd, toRemove, toUpdate } = changes;
  const parts: JSX.Element[] = [];
  if (toAdd.length > 0) {
    parts.push(
      <span className={styles.add} key="add">
        {T(["steam.dialog.summary_add", { count: toAdd.length }])}
      </span>
    );
  }
  if (toRemove.length > 0) {
    parts.push(
      <span className={styles.remove} key="remove">
        {T(["steam.dialog.summary_remove", { count: toRemove.length }])}
      </span>
    );
  }
  if (toUpdate.length > 0) {
    parts.push(
      <span key="update">
        {T(["steam.dialog.summary_update", { count: toUpdate.length }])}
      </span>
    );
  }

  if (parts.length === 0) {
    return (
      <span className={classNames(styles.changes, styles.clean)}>
        {T(["steam.dialog.no_changes"])}
      </span>
    );
  }
  return (
    <span className={styles.changes}>
      {parts.map((part, i) => (
        <React.Fragment key={part.key}>
          {i > 0 ? " · " : null}
          {part}
        </React.Fragment>
      ))}
    </span>
  );
};

/** collapsed facts about shortcuts.vdf, `children` goes in the summary */
const DetailsLine = ({
  snapshot,
  children,
}: {
  snapshot: Snapshot;
  children: React.ReactNode;
}) => {
  if (!snapshot.steamRoot || !snapshot.userId) {
    return null;
  }

  let file = snapshot.shortcutsPath ?? "";
  if (file.startsWith(snapshot.steamRoot)) {
    file = file.slice(snapshot.steamRoot.length + 1);
  }
  const user = snapshot.users.find((u) => u.id === snapshot.userId);

  return (
    <details className={styles.details}>
      <summary>
        <Icon icon="triangle-right" />
        <span>shortcuts.vdf</span>
        <span className={styles.filler} />
        {children}
      </summary>
      <div className={styles.grid}>
        <div className={styles.label}>
          {T(["steam.dialog.details.steam_root"])}
        </div>
        <div
          className={classNames(styles.value, styles.mono)}
          title={snapshot.steamRoot}
        >
          {snapshot.steamRoot}
        </div>
        <div className={styles.label}>{T(["steam.dialog.details.user"])}</div>
        <div className={classNames(styles.value, styles.mono)}>
          {user ? userLabel(user) : snapshot.userId}
        </div>
        <div className={styles.label}>{T(["steam.dialog.details.file"])}</div>
        <div
          className={classNames(styles.value, styles.mono)}
          title={snapshot.shortcutsPath ?? ""}
        >
          {snapshot.fileExists ? file : T(["steam.dialog.details.missing"])}
        </div>
        <div className={styles.label}>
          {T(["steam.dialog.details.entries"])}
        </div>
        <div className={styles.value}>
          {snapshot.totalEntries !== null
            ? T([
                "steam.dialog.details.entries_value",
                {
                  itch: snapshot.entries.length,
                  total: snapshot.totalEntries,
                },
              ])
            : "—"}
        </div>
        <div className={styles.label}>{T(["steam.dialog.details.backup"])}</div>
        <div className={classNames(styles.value, styles.mono)}>
          {snapshot.backupExists
            ? "shortcuts.vdf.itch-bak"
            : T(["steam.dialog.details.none"])}
        </div>
        <div className={styles.label}>{T(["steam.dialog.details.steam"])}</div>
        <div
          className={classNames(
            styles.value,
            snapshot.steamRunning && styles.caution
          )}
        >
          {T([
            snapshot.steamRunning
              ? "steam.dialog.details.running"
              : "steam.dialog.details.not_running",
          ])}
        </div>
        {snapshot.fileSize !== null ? (
          <>
            <div className={styles.label}>
              {T(["steam.dialog.details.size"])}
            </div>
            <div className={styles.value}>{fileSize(snapshot.fileSize)}</div>
          </>
        ) : null}
        {snapshot.fileMtimeMs !== null ? (
          <>
            <div className={styles.label}>
              {T(["steam.dialog.details.modified"])}
            </div>
            <div className={styles.value}>
              <TimeAgo date={new Date(snapshot.fileMtimeMs)} />
            </div>
          </>
        ) : null}
      </div>
    </details>
  );
};

type Props = ModalWidgetProps<SteamShortcutsParams, SteamShortcutsResponse>;

const SteamShortcuts = ({ modal }: Props) => {
  const dispatch = useAppDispatch();
  const params = modal.widgetParams;
  const { snapshot, saving, loading, saveProgress } = params;
  const { initialGameId, initialMode, directTargets } = params;
  const busy = saving || loading;
  const rows = rowsOf(params);
  const key = baselineKeyOf(rows);

  // the baseline for an account. `stage` also checks the game the dialog
  // was opened for
  const freshDraft = (stage: boolean): Draft => {
    const checked = baselineChecked(rows);
    if (stage && initialGameId && checked[initialGameId] === false) {
      checked[initialGameId] = true;
    }
    return {
      baselineKey: key,
      userId: snapshot.userId,
      checked,
      modes: {},
      initialPending: stage && !!initialGameId,
      pendingInitialMode: stage && !!(initialGameId && initialMode),
    };
  };
  const [draft, setDraft] = useState(() => freshDraft(true));

  // adjusted during render so a new baseline never shows the old staging
  if (snapshot.userId !== draft.userId) {
    // another account: the game still needs adding there, unless it was
    // unchecked or already saved
    setDraft(
      freshDraft(
        draft.initialPending &&
          !!initialGameId &&
          !!draft.checked[initialGameId]
      )
    );
  } else if (key !== draft.baselineKey) {
    // a save (or external change) replaced the union; polling updates
    // that only flip steamRunning keep the same key and keep staging
    setDraft({
      ...draft,
      baselineKey: key,
      checked: baselineChecked(rows),
      modes: {},
      initialPending: false,
      pendingInitialMode: false,
    });
  } else if (draft.pendingInitialMode && directTargets && initialGameId) {
    // a requested direct mode only applies once the game is known to
    // have a direct target; otherwise the row stays in itch mode
    const canApply =
      initialMode === "itch" || directTargets[initialGameId] != null;
    setDraft({
      ...draft,
      pendingInitialMode: false,
      modes:
        canApply && initialMode
          ? { ...draft.modes, [initialGameId]: initialMode }
          : draft.modes,
    });
  }

  const { checked, modes } = draft;
  const changes = pendingChanges(rows, checked, modes);
  const { toAdd, toRemove, toUpdate } = changes;
  const dirty = toAdd.length > 0 || toRemove.length > 0 || toUpdate.length > 0;

  const onClose = () => {
    dispatch(actions.closeModal({ wind: ambientWind(), id: modal.id }));
  };

  const toggle = (gameId: number) => {
    setDraft((draft) => ({
      ...draft,
      checked: { ...draft.checked, [gameId]: !draft.checked[gameId] },
    }));
  };

  const toggleMode = (row: RowData) => {
    setDraft((draft) => {
      const next = nextMode(row, draft.modes);
      return next === stagedMode(row, draft.modes)
        ? draft
        : { ...draft, modes: { ...draft.modes, [row.gameId]: next } };
    });
  };

  const setAll = (predicate: (row: RowData) => boolean | undefined) => {
    setDraft((draft) => {
      const checked = { ...draft.checked };
      for (const row of rows) {
        const value = predicate(row);
        if (value !== undefined) {
          checked[row.gameId] = value;
        }
      }
      return { ...draft, checked };
    });
  };

  const onSave = () => {
    if (busy) {
      return;
    }
    const ensure = new Map<number, SteamShortcutMode>();
    for (const r of [...toAdd, ...toUpdate]) {
      if (r.installed) {
        ensure.set(r.gameId, stagedMode(r, modes));
      }
    }
    dispatch(
      actions.steamShortcutsSave({
        ensure: [...ensure].map(([gameId, mode]) => ({ gameId, mode })),
        // uninstalled entries can't go through ensure; the repair path
        // still heals their launcher-derived fields
        repairGameIds: toUpdate.map((r) => r.gameId),
        removeGameIds: toRemove.map((r) => r.gameId),
      })
    );
  };

  let body: JSX.Element;
  if (!snapshot.steamRoot) {
    body = (
      <Unavailable message={["steam.error.not_found"]} onClose={onClose} />
    );
  } else if (!snapshot.userId) {
    body = <Unavailable message={["steam.error.no_user"]} onClose={onClose} />;
  } else {
    body = (
      <>
        <div className={styles.intro}>{T(["steam.dialog.intro"])}</div>
        <AccountSelect snapshot={snapshot} loading={loading} busy={busy} />
        <div className={classNames(styles.body, loading && styles.loading)}>
          <div className={styles.list}>
            <div className={styles.listHeader}>
              <div className={styles.listLabel}>
                {T(["steam.dialog.list_header"])}
              </div>
              <button
                className={styles.bulkButton}
                disabled={busy}
                onClick={() =>
                  setAll((row) => (row.installed ? true : undefined))
                }
                data-rh={JSON.stringify(["steam.dialog.add_installed_hint"])}
                data-rh-at="top"
              >
                <Icon icon="plus" />
                {T(["steam.dialog.add_installed"])}
              </button>
              <button
                className={styles.bulkButton}
                disabled={busy}
                onClick={() =>
                  setAll((row) => (!row.installed ? false : undefined))
                }
                data-rh={JSON.stringify(["steam.dialog.remove_missing_hint"])}
                data-rh-at="top"
              >
                <Icon icon="uninstall" />
                {T(["steam.dialog.remove_missing"])}
              </button>
              <button
                className={styles.bulkButton}
                disabled={busy}
                onClick={() => setAll(() => false)}
                data-rh={JSON.stringify(["steam.dialog.remove_all_hint"])}
                data-rh-at="top"
              >
                <Icon icon="uninstall" />
                {T(["steam.dialog.remove_all"])}
              </button>
            </div>
            <div className={styles.rows}>
              {rows.length === 0 ? (
                <div className={styles.row}>
                  <span className={styles.rowHint}>
                    {T(["steam.dialog.empty"])}
                  </span>
                </div>
              ) : (
                rows.map((row) => (
                  <ShortcutRow
                    key={row.gameId}
                    row={row}
                    checked={!!checked[row.gameId]}
                    modes={modes}
                    disabled={busy}
                    onToggle={() => toggle(row.gameId)}
                    onToggleMode={() => toggleMode(row)}
                  />
                ))
              )}
            </div>
          </div>
          <DirectCallout
            staged={rows.filter(
              (r) => !!checked[r.gameId] && stagedMode(r, modes) === "direct"
            )}
          />
          <DetailsLine snapshot={snapshot}>
            <ChangesStatus
              saving={saving}
              saveProgress={saveProgress}
              changes={changes}
            />
          </DetailsLine>
        </div>
        <ModalButtons>
          <Button label={T(["prompt.action.close"])} onClick={onClose} />
          <Filler />
          <Button
            primary
            disabled={busy || !dirty || snapshot.steamRunning}
            iconComponent={saving ? <LoadingCircle progress={-1} /> : undefined}
            label={T([saving ? "steam.dialog.saving" : "steam.dialog.save"])}
            onClick={onSave}
          />
        </ModalButtons>
      </>
    );
  }

  return (
    <ModalWidgetDiv>
      <div className={styles.container}>
        {snapshot.lastOpError ? (
          <div className={classNames(styles.callout, styles.error)}>
            <Icon icon="error" />
            <span>{T(snapshot.lastOpError)}</span>
          </div>
        ) : null}
        {snapshot.parseError ? (
          <div className={classNames(styles.callout, styles.error)}>
            <Icon icon="error" />
            <span>
              {T(["steam.dialog.parse_error"])} {snapshot.parseError}
            </span>
          </div>
        ) : null}
        {snapshot.steamRunning ? (
          <div className={styles.callout}>
            <Icon icon="warning" />
            <span>{T(["steam.dialog.steam_running"])}</span>
          </div>
        ) : null}

        {body}
      </div>
    </ModalWidgetDiv>
  );
};

export default SteamShortcuts;
