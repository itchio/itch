import ospath from "path";
import { formatExitCode } from "common/format/exit-code";
import spawn from "main/os/spawn";
import env from "main/env";
import { MinimalContext } from "main/context";
import { Store } from "common/types";
import { Logger } from "common/logger";

export const itchSetupLock = {
  reason: null as string | null,
  async with(
    logger: Logger,
    reason: string,
    f: () => Promise<void>
  ): Promise<boolean> {
    if (this.reason) {
      logger.info(`itch-setup lock is already acquired (${this.reason})`);
      return false;
    }

    try {
      this.reason = reason;
      await f();
    } finally {
      this.reason = null;
    }
    return true;
  },
};

export interface RunItchSetupOpts {
  args: string[];
  logger: Logger;
  onMessage: (msg: ISM) => void;
}

// postSwitch only fires on package switches the running app performs;
// this heals launchers that went stale while an app without that hook
// updated the package
export async function syncItchSetupLauncher(store: Store, logger: Logger) {
  try {
    await itchSetupLock.with(logger, "sync launcher", async () => {
      await runItchSetup(store, {
        logger,
        args: ["--sync-launcher"],
        onMessage: () => {},
      });
    });
  } catch (e) {
    logger.warn(`could not sync itch-setup launcher: ${e}`);
  }
}

export async function runItchSetup(
  store: Store,
  opts: RunItchSetupOpts
): Promise<boolean> {
  const { args, logger, onMessage } = opts;

  const rs = store.getState();
  const pkg = rs.broth.packages["itch-setup"];
  if (pkg.stage !== "idle") {
    logger.warn(`itch-setup: wanted pkg stage idle but got '${pkg.stage}'`);
    return false;
  }

  const prefix = pkg.versionPrefix;
  if (!prefix) {
    logger.warn(`itch-setup: no prefix (not installed yet?)`);
    return false;
  }

  const code = await spawn({
    ctx: new MinimalContext(),
    logger: logger.child(__filename),
    command: ospath.join(prefix, "itch-setup"),
    args: ["--appname", env.appName, ...args],
    onToken: (tok: string) => {
      try {
        const msg = JSON.parse(tok) as ISM;
        onMessage(msg);
      } catch (e) {
        logger.debug(`> ${tok}`);
      }
    },
    onErrToken: (tok: string) => {
      logger.debug(`> ${tok}`);
    },
  });
  if (code !== 0) {
    logger.warn(
      `itch-setup ${args.join(" ")} exited with ${formatExitCode(code)}`
    );
  }
  return true;
}

export interface ISM {
  type:
    | "log"
    | "progress"
    | "installing-update"
    | "update-ready"
    | "update-requires-elevation"
    | "no-update-available"
    | "update-failed"
    | "ready-to-relaunch";
  payload: any;
}

export interface ISM_Log {
  level: string;
  message: string;
}

export interface ISM_Progress {
  progress: number;
  bps: number;
  eta: number;
}

export interface ISM_InstallingUpdate {
  version: string;
}

export interface ISM_UpdateReady {
  version: string;
}

export interface ISM_UpdateRequiresElevation {
  version: string;
}

export interface ISM_UpdateFailed {
  message: string;
}

export interface ISM_ReadyToRelaunch {}
