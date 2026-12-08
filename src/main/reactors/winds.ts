import { getErrorStack } from "common/butlerd/errors";
import { actions } from "common/actions";
import { codGray } from "common/constants/colors";
import {
  normalizeURL,
  opensInWindow,
  titleBarHeight,
} from "common/constants/windows";
import env from "main/env";
import { t } from "common/format/t";
import { Space } from "common/helpers/space";
import modals from "main/modals";
import {
  NativeWindowState,
  PreferencesState,
  RootState,
  Store,
  WindRole,
} from "common/types";
import config from "main/util/config";
import { partitionForApp } from "common/util/partition-for-user";
import {
  getInjectPath,
  getImagePath,
  getRendererFilePath,
} from "main/util/resources";
import { Watcher } from "common/util/watcher";
import {
  app,
  BrowserWindow,
  BrowserWindowConstructorOptions,
  screen,
  session,
  Session,
} from "electron";
import fs from "fs";
import { mainLogger } from "main/logger";
import { registerItchProtocol } from "main/net/register-itch-protocol";
import {
  registerShellProtocol,
  SHELL_ENTRY_PATH,
  SHELL_ORIGIN,
} from "main/net/register-shell-protocol";
import { promisedModal } from "main/reactors/modals";
import { openAppDevTools } from "main/reactors/open-app-devtools";
import { hookWebContentsContextMenu } from "main/reactors/web-contents-context-menu";
import { basename, dirname } from "path";
import { stringify, ParsedUrlQueryInput } from "querystring";
import { createSelector } from "reselect";
import { debounce } from "common/util/rate-limit";

const logger = mainLogger.child(__filename);
let dispatchedBoot = false;
let prebootDone = false;
let rootWindowReady = false;
let devRendererReloadWatcherStarted = false;

type AppCommand = "browser-backward" | "browser-forward";

const BOUNDS_CONFIG_KEY = "main_window_bounds";
const MAXIMIZED_CONFIG_KEY = "main_window_maximized";

const macOs = process.platform === "darwin";

function dispatchBootWhenReady(store: Store) {
  if (dispatchedBoot) {
    return;
  }
  if (!prebootDone) {
    logger.debug(`Waiting on preboot to dispatch boot`);
    return;
  }
  if (!rootWindowReady) {
    logger.debug(`Waiting on root window to dispatch boot`);
    return;
  }
  dispatchedBoot = true;
  store.dispatch(actions.boot({}));
}

async function createRootWindow(store: Store) {
  const wind = "root";
  const role: WindRole = "main";
  const userBounds = config.get(BOUNDS_CONFIG_KEY) || {};
  const bounds = {
    x: -1,
    y: -1,
    width: 1250,
    height: 720,
    ...userBounds,
  };
  const { width, height } = bounds;
  const center = bounds.x === -1 && bounds.y === -1;

  // The --hidden flag is injected into the Exec= line of the autostart
  // .desktop file (see open-at-login.ts), so it's only present on launches
  // triggered by login autostart — not on manual launches via menu/desktop.
  // We can't use the openAsHidden preference directly here because the user
  // expects manual launches to still show a window.
  const startHidden = process.argv.includes("--hidden");

  let opts: Electron.BrowserWindowConstructorOptions = {
    ...commonBrowserWindowOpts(store),
    title: app.getName(),
    width,
    height,
    center,
    // Avoid Electron's default show:true painting a frame before we decide.
    show: false,
  };
  const nativeWindow = new BrowserWindow(opts);
  store.dispatch(
    actions.windOpened({
      wind,
      role,
      nativeId: nativeWindow.id,
      initialURL: "itch://library",
    })
  );

  if (process.platform === "darwin") {
    try {
      app.dock?.setIcon(getIconPath());
    } catch (err) {
      logger.warn(`Could not set dock icon: ${getErrorStack(err)}`);
    }
  }

  if (!center) {
    nativeWindow.setPosition(bounds.x, bounds.y);
  }
  ensureWindowInsideDisplay(nativeWindow);

  nativeWindow.on("close", (e: any) => {});

  hookNativeWindow(store, wind, nativeWindow);

  nativeWindow.on("maximize", () => {
    config.set(MAXIMIZED_CONFIG_KEY, true);
  });

  nativeWindow.on("unmaximize", () => {
    config.set(MAXIMIZED_CONFIG_KEY, false);
  });

  nativeWindow.loadURL(makeAppURL({ wind, role }));

  if (!startHidden) {
    nativeWindow.show();
  }

  if (parseInt(process.env.DEVTOOLS || "0", 10) > 0) {
    openAppDevTools(nativeWindow);
  }
}

/**
 * Make sure the window isn't outside the bounds of the screen,
 * cf. https://github.com/itchio/itch/issues/1051
 */
function ensureWindowInsideDisplay(nativeWindow: Electron.BrowserWindow) {
  // getBounds()/setBounds() work on hidden windows, so we don't gate on
  // isVisible() — that would no-op the check during root-window creation
  // (we now construct with show:false) and skip the #1051 protection.
  if (!nativeWindow) {
    return;
  }

  const originalBounds = nativeWindow.getBounds();
  const display = screen.getDisplayMatching(originalBounds);
  if (!display) {
    logger.warn(`No display found matching ${JSON.stringify(originalBounds)}`);
    return;
  }

  const displayBounds = display.bounds;
  let bounds = originalBounds;

  const displayLeft = displayBounds.x;
  if (bounds.x < displayLeft) {
    logger.debug(`overlapped left`);
    bounds = { ...bounds, x: displayLeft };
  }

  const displayTop = displayBounds.y;
  if (bounds.y < displayTop) {
    logger.debug(`overlapped top`);
    bounds = { ...bounds, y: displayTop };
  }

  const displayRight = displayBounds.width + displayBounds.x;
  if (bounds.x + bounds.width > displayRight) {
    logger.debug(`overlapped right`);
    bounds = { ...bounds, x: displayRight - bounds.width };
  }

  const displayBottom = displayBounds.height + displayBounds.y;
  if (bounds.y + bounds.height > displayBottom) {
    logger.debug(`overlapped bottom`);
    bounds = { ...bounds, y: displayBottom - bounds.height };
  }

  if (bounds !== originalBounds) {
    logger.debug(`final bounds: ${JSON.stringify(bounds)}`);
    nativeWindow.setBounds(bounds);
  }
}

async function hideWindow() {
  const window = BrowserWindow.getFocusedWindow();
  if (window) {
    window.close();
  }
}

async function exitFullScreen() {
  const nativeWindow = BrowserWindow.getFocusedWindow();
  if (nativeWindow && nativeWindow.isFullScreen()) {
    nativeWindow.setFullScreen(false);
  }
}

function ensureMainWindowInsideDisplay(store: Store) {
  const nativeWindow = getNativeWindow(store.getState(), "root");
  if (nativeWindow) {
    return ensureWindowInsideDisplay(nativeWindow);
  }
}

let secondaryWindowSeed = 1;

export default function (watcher: Watcher) {
  mountDevRendererReloadWatcher();

  let subWatcher: Watcher;

  const refreshSelectors = (rs: RootState) => {
    watcher.removeSub(subWatcher);
    subWatcher = makeSubWatcher(rs);
    watcher.addSub(subWatcher);
  };

  watcher.on(actions.openModal, async (store, action) => {
    const { wind } = action.payload;
    const nativeWin = getNativeWindow(store.getState(), wind);
    if (nativeWin) {
      nativeWin.show();
    }
  });

  watcher.on(actions.windOpened, async (store, action) => {
    refreshSelectors(store.getState());
  });

  watcher.on(actions.windClosed, async (store, action) => {
    refreshSelectors(store.getState());
  });

  watcher.on(actions.windZoomChanged, async (store, action) => {
    if (process.platform === "darwin") {
      return;
    }
    const nativeWindow = getNativeWindow(store.getState(), action.payload.wind);
    if (nativeWindow) {
      nativeWindow.setTitleBarOverlay(
        titleBarOverlay(nativeWindow.webContents.getZoomFactor())
      );
    }
  });

  watcher.on(actions.prebootDone, async (store, action) => {
    prebootDone = true;
    dispatchBootWhenReady(store);
  });

  watcher.on(actions.rootWindowReady, async (store, action) => {
    rootWindowReady = true;
    dispatchBootWhenReady(store);
  });

  watcher.on(actions.preboot, async (store, action) => {
    await createRootWindow(store);
  });

  watcher.on(actions.preferencesLoaded, async (store, action) => {
    const hidden = process.argv.includes("--hidden");
    if (!hidden) {
      store.dispatch(actions.focusWind({ wind: "root" }));
    }

    screen.on("display-added", () => ensureMainWindowInsideDisplay(store));
    screen.on("display-removed", () => ensureMainWindowInsideDisplay(store));
    screen.on("display-metrics-changed", () =>
      ensureMainWindowInsideDisplay(store)
    );
  });

  watcher.on(actions.focusWind, async (store, action) => {
    const { wind } = action.payload;
    const nativeWindow = getNativeWindow(store.getState(), wind);
    const { toggle } = action.payload;

    if (nativeWindow) {
      if (toggle && nativeWindow.isVisible()) {
        nativeWindow.hide();
      } else {
        if (wind === "root") {
          if (!nativeWindow.isVisible() || nativeWindow.isMinimized()) {
            nativeWindow.show();
          }
          nativeWindow.focus();
          const maximized = config.get(MAXIMIZED_CONFIG_KEY) || false;
          if (maximized && !macOs) {
            nativeWindow.maximize();
          }

          if (!maximized) {
            ensureWindowInsideDisplay(nativeWindow);
          }
        }
      }
    }
  });

  watcher.on(actions.hideWind, async (store, action) => {
    hideWindow();
  });

  watcher.on(actions.commandBack, async (store, action) => {
    exitFullScreen();
  });

  watcher.on(actions.windBoundsChanged, async (store, action) => {
    const { wind, bounds } = action.payload;
    const nativeWindow = getNativeWindow(store.getState(), wind);
    if (!nativeWindow || nativeWindow.isMaximized()) {
      // don't store bounds when maximized
      return;
    }

    if (wind === "root") {
      config.set(BOUNDS_CONFIG_KEY, bounds);
    } else {
      const props = store.getState().winds[wind].properties;
      const { initialURL } = props;
      const configKey = `${initialURL}-bounds`;
      config.set(configKey, bounds);
    }
  });

  watcher.on(actions.closeTabOrAuxWindow, async (store, action) => {
    const { wind } = action.payload;
    store.dispatch(actions.closeCurrentTab({ wind }));
  });

  watcher.on(actions.quitWhenMain, async (store, action) => {
    const mainId = getNativeState(store.getState(), "root")?.id;
    const focused = BrowserWindow.getFocusedWindow();

    if (focused) {
      if (focused.id === mainId) {
        store.dispatch(actions.quit({}));
      } else {
        focused.close();
      }
    }
  });

  watcher.on(actions.quit, async (store, action) => {
    const { tasks } = store.getState().tasks;
    let runningGameIds: number[] = [];
    for (const taskId of Object.keys(tasks)) {
      const task = tasks[taskId];
      if (task.name === "launch") {
        runningGameIds.push(task.gameId);
      }
    }

    if (runningGameIds.length > 0) {
      const res = await promisedModal(
        store,
        modals.confirmQuit.make({
          wind: "root",
          title: ["prompt.confirm_quit.title"],
          message: ["prompt.confirm_quit.message"],
          buttons: [
            {
              label: ["prompt.action.quit_and_close_all"],
              action: actions.modalResponse({}),
            },
            "cancel",
          ],
          widgetParams: {
            gameIds: runningGameIds,
          },
        })
      );

      if (!res) {
        store.dispatch(actions.cancelQuit({}));
        return;
      }
    }

    store.dispatch(actions.performQuit({}));
  });

  watcher.on(actions.performQuit, async (store, action) => {
    app.exit(0);
  });

  watcher.on(actions.openWind, async (store, action) => {
    let { initialURL } = action.payload;
    const rs = store.getState();

    initialURL = normalizeURL(initialURL);

    const secondaryWindowParams = opensInWindow(initialURL);
    if (secondaryWindowParams) {
      // see if we already have a window with that initialURL
      for (const wind of Object.keys(rs.winds)) {
        const windState = rs.winds[wind];
        if (windState.properties.initialURL === initialURL) {
          const nativeWin = getNativeWindow(rs, wind);
          if (nativeWin) {
            nativeWin.show();
            nativeWin.focus();
            return;
          }
        }
      }
    }

    let width = 800;
    let height = 600;
    if (secondaryWindowParams) {
      width = secondaryWindowParams.width || width;
      height = secondaryWindowParams.height || height;
    }
    const opts: BrowserWindowConstructorOptions = {
      ...commonBrowserWindowOpts(store),
      title: app.getName(),
      width,
      height,
    };

    const nativeWindow = new BrowserWindow(opts);
    const wind = `secondary-${secondaryWindowSeed++}`;
    const role: WindRole = "secondary";
    store.dispatch(
      actions.windOpened({
        wind,
        role,
        nativeId: nativeWindow.id,
        initialURL: initialURL,
      })
    );

    const configKey = `${initialURL}-bounds`;
    const bounds = config.get(configKey);
    if (bounds) {
      nativeWindow.setBounds(bounds);
    }

    nativeWindow.loadURL(makeAppURL({ wind, role }));
    hookNativeWindow(store, wind, nativeWindow);
  });

  watcher.on(actions.closeWind, async (store, action) => {
    const { wind } = action.payload;
    const rs = store.getState();
    const nw = getNativeWindow(rs, wind);
    if (nw) {
      nw.close();
    }
  });

  watcher.on(actions.loggedOut, async (store, action) => {
    const rs = store.getState();

    let closeUnlessMain = (wind: string) => {
      console.log(`considering whether to close ${wind}...`);
      const ws = rs.winds[wind];
      if (!ws) {
        return;
      }
      const props = ws.properties;
      if (!props) {
        return;
      }
      if (props.role === "main") {
        return;
      }

      const nw = getNativeWindow(rs, wind);
      if (!nw) {
        return;
      }
      if (nw.isDestroyed()) {
        return;
      }
      nw.close();
    };

    for (const wind of Object.keys(rs.winds)) {
      closeUnlessMain(wind);
    }
  });
}

const debouncedReloadAllWindows = debounce(() => {
  const windows = BrowserWindow.getAllWindows();
  if (windows.length === 0) {
    return;
  }

  logger.info(`Renderer bundle changed, reloading ${windows.length} window(s)`);
  windows.forEach((win) => {
    if (!win.isDestroyed()) {
      win.webContents.reloadIgnoringCache();
    }
  });
}, 150);

function mountDevRendererReloadWatcher() {
  if (!env.development || devRendererReloadWatcherStarted) {
    return;
  }

  devRendererReloadWatcherStarted = true;

  const rendererBundlePath = getRendererFilePath("renderer.bundle.js");
  const rendererDir = dirname(rendererBundlePath);
  const rendererBundleName = basename(rendererBundlePath);

  try {
    const fileWatcher = fs.watch(rendererDir, (_eventType, filename) => {
      if (!filename) {
        return;
      }
      if (String(filename) !== rendererBundleName) {
        return;
      }
      debouncedReloadAllWindows();
    });

    fileWatcher.on("error", (e) => {
      logger.warn(`Dev renderer reload watcher errored: ${e?.stack || e}`);
    });

    app.on("before-quit", () => {
      fileWatcher.close();
    });

    logger.info(`Watching ${rendererBundlePath} for dev renderer reloads`);
  } catch (e) {
    logger.warn(
      `Could not start dev renderer reload watcher: ${getErrorStack(e)}`
    );
  }
}

interface AppURLParams extends ParsedUrlQueryInput {
  wind: string;
  role: WindRole;
}

function makeAppURL(params: AppURLParams): string {
  return `${SHELL_ORIGIN}${SHELL_ENTRY_PATH}?${stringify(params)}`;
}

function getIconPath(): string {
  let iconName = "icon";
  if (process.platform === "win32") {
    iconName = "icon-32";
  } else if (process.platform === "darwin") {
    // squircle variant matching the modern macOS icon style
    iconName = "icon-macos";
  }

  return getImagePath("window/" + env.appName + "/" + iconName + ".png");
}

// The overlay's height is in screen pixels and the title bar's in css pixels,
// so it has to be scaled by the page's zoom to stay as tall as the title bar
function titleBarOverlay(zoomFactor: number) {
  return {
    color: codGray,
    symbolColor: "#dad2d2",
    height: Math.floor(titleBarHeight * zoomFactor),
  };
}

// zoom is kept per origin, so a new window loads at the root window's zoom
function appZoomFactor(store: Store): number {
  const root = getNativeWindow(store.getState(), "root");
  return root ? root.webContents.getZoomFactor() : 1;
}

function commonBrowserWindowOpts(
  store: Store
): Partial<BrowserWindowConstructorOptions> {
  return {
    icon: getIconPath(),
    autoHideMenuBar: true,
    backgroundColor: codGray,
    titleBarStyle: "hidden",
    // macOS keeps its native traffic lights; elsewhere the overlay draws
    // native controls that follow the system's button layout and order.
    ...(process.platform === "darwin"
      ? {}
      : {
          titleBarOverlay: titleBarOverlay(appZoomFactor(store)),
        }),
    webPreferences: {
      webSecurity: true,
      nodeIntegration: false,
      sandbox: false,
      contextIsolation: true,
      // needed for the web browser part of itch
      webviewTag: true,
      // custom session with `itch://` protocol support
      session: getAppSession(store),
      preload: getInjectPath("preload"),
    },
  };
}

let _cachedAppSession: Session;

function getAppSession(store: Store): Session {
  if (!_cachedAppSession) {
    _cachedAppSession = session.fromPartition(partitionForApp(), {
      // Disable cache in development so renderer refresh always picks latest bundles.
      cache: env.development ? false : true,
    });

    // this works around https://github.com/itchio/itch/issues/2039
    registerItchProtocol(store, _cachedAppSession);
    registerShellProtocol(_cachedAppSession);
  }

  return _cachedAppSession;
}

function hookMouseNavigationButtons(
  store: Store,
  wind: string,
  contents: Electron.WebContents
) {
  contents.on("input-event", (_e, inputEvent) => {
    if (inputEvent.type !== "mouseUp") {
      return;
    }
    // the InputEvent typings omit `button`, and "back"/"forward" values
    // (mouse buttons 4/5) aren't in MouseInputEvent's declared union
    const { button } = inputEvent as { button?: string };
    if (button === "back") {
      store.dispatch(actions.commandGoBack({ wind }));
    } else if (button === "forward") {
      store.dispatch(actions.commandGoForward({ wind }));
    }
  });
}

function hookNativeWindow(
  store: Store,
  wind: string,
  nativeWindow: BrowserWindow
) {
  hookWebContentsContextMenu(nativeWindow.webContents, wind, store);

  nativeWindow.on("focus", (e: any) => {
    store.dispatch(actions.windFocusChanged({ wind, focused: true }));
  });

  nativeWindow.on("blur", (e: any) => {
    store.dispatch(actions.windFocusChanged({ wind, focused: false }));
  });

  nativeWindow.on("enter-full-screen", () => {
    store.dispatch(actions.windFullscreenChanged({ wind, fullscreen: true }));
  });

  nativeWindow.on("leave-full-screen", () => {
    store.dispatch(actions.windFullscreenChanged({ wind, fullscreen: false }));
  });

  nativeWindow.on("enter-html-full-screen", () => {
    store.dispatch(
      actions.windHtmlFullscreenChanged({ wind, htmlFullscreen: true })
    );
  });
  nativeWindow.on("leave-html-full-screen", () => {
    store.dispatch(
      actions.windHtmlFullscreenChanged({ wind, htmlFullscreen: false })
    );
  });

  nativeWindow.on("maximize", () => {
    const ns = store.getState().winds[wind].native;
    if (!ns.maximized) {
      store.dispatch(actions.windMaximizedChanged({ wind, maximized: true }));
    }
  });

  nativeWindow.on("unmaximize", () => {
    const ns = store.getState().winds[wind].native;
    if (ns.maximized) {
      store.dispatch(actions.windMaximizedChanged({ wind, maximized: false }));
    }
  });

  nativeWindow.on("app-command", (e, cmd) => {
    switch (cmd as AppCommand) {
      case "browser-backward":
        store.dispatch(
          actions.commandGoBack({
            wind,
          })
        );
        break;
      case "browser-forward":
        store.dispatch(
          actions.commandGoForward({
            wind,
          })
        );
        break;
      default:
      // ignore unknown app commands
    }
  });

  if (macOs || process.platform === "win32") {
    // macOS never emits "app-command", and on Windows it stops firing
    // after loadURL (electron#17134), so handle back/forward mouse
    // buttons at the input-event level, for both the window itself and
    // any attached webview (the in-app browser). Linux sticks with
    // "app-command" alone, otherwise both paths fire per click.
    hookMouseNavigationButtons(store, wind, nativeWindow.webContents);
    nativeWindow.webContents.on("did-attach-webview", (_e, webContents) => {
      hookMouseNavigationButtons(store, wind, webContents);
    });
  }

  const debouncedBounds = debounce(() => {
    if (nativeWindow.isDestroyed()) {
      return;
    }
    const windowBounds = nativeWindow.getBounds();
    store.dispatch(actions.windBoundsChanged({ wind, bounds: windowBounds }));
  }, 2000);

  nativeWindow.on("move", () => {
    debouncedBounds();
  });

  nativeWindow.on("resize", () => {
    debouncedBounds();
  });

  nativeWindow.on("close", (e: any) => {
    const rs = store.getState();
    if (wind === "root") {
      const prefs =
        rs.preferences || ({ closeToTray: true } as PreferencesState);

      let { closeToTray } = prefs;
      if (rs.system.macos) {
        closeToTray = true;
      }
      if (env.integrationTests) {
        // always quit on close in testing
        closeToTray = false;
      }

      if (rs.system.quitting) {
        if ((rs.winds[wind]?.modals?.length ?? 0) > 0) {
          // the quit is waiting on its confirmation, which shows in
          // this window
          logger.debug("On window.close: quit needs an answer, staying open");
          e.preventDefault();
        } else {
          logger.debug("On window.close: quitting, letting it close");
        }
        return;
      }
      if (closeToTray) {
        logger.debug("On window.close: close to tray enabled");
      } else {
        logger.debug("On window.close: close to tray disabled, quitting!");
        // the window stays until the quit goes through: it may have to
        // show the confirmation first, and cancelling that keeps it
        e.preventDefault();
        process.nextTick(() => {
          store.dispatch(actions.quit({}));
        });
        return;
      }

      // hide, never destroy
      e.preventDefault();
      nativeWindow.hide();

      if (!prefs.gotMinimizeNotification && !store.getState().system.macos) {
        store.dispatch(
          actions.updatePreferences({
            gotMinimizeNotification: true,
          })
        );

        const i18n = store.getState().i18n;
        store.dispatch(
          actions.notify({
            title: t(i18n, ["notification.see_you_soon.title"]),
            body: t(i18n, ["notification.see_you_soon.message"]),
          })
        );
      }
    } else {
      store.dispatch(actions.windClosed({ wind }));
    }
  });

  nativeWindow.on("closed", () => {
    store.dispatch(actions.windClosed({ wind }));
  });

  // an Escape that started on a modal belongs to the native dialog, even
  // if the modal is gone by the time the key is released
  let escapeForModal = false;
  nativeWindow.webContents.on(
    "before-input-event",
    (ev: Electron.Event, input: Electron.Input) => {
      if (input.key !== "Escape") {
        return;
      }
      const hasModal = store.getState().winds[wind]?.modals?.length > 0;
      if (input.type === "keyDown") {
        if (!input.isAutoRepeat) {
          escapeForModal = hasModal;
        }
      } else if (input.type === "keyUp") {
        if (!escapeForModal && !hasModal) {
          store.dispatch(actions.commandBack({ wind }));
        }
        escapeForModal = false;
      }
    }
  );

  nativeWindow.webContents.setWindowOpenHandler(({ url, disposition }) => {
    logger.debug(
      `new-window fired for ${url}, navigating instead (in wind ${wind})`
    );
    const background = disposition === "background-tab";
    store.dispatch(actions.navigate({ url, wind, background }));
    return { action: "deny" };
  });
}

export function getNativeState(
  rs: RootState,
  wind: string
): NativeWindowState | null {
  const w = rs.winds[wind];
  if (w) {
    return w.native;
  }
  return null;
}

export function getNativeWindow(
  rs: RootState,
  wind: string
): BrowserWindow | null {
  const ns = getNativeState(rs, wind);
  if (ns && ns.id !== null) {
    return BrowserWindow.fromId(ns.id);
  }
  return null;
}

function makeSubWatcher(rs: RootState) {
  const watcher = new Watcher(mainLogger);
  for (const window of Object.keys(rs.winds)) {
    watcher.onStateChange({
      makeSelector: (store, schedule) => {
        const getI18n = (rs: RootState) => rs.i18n;
        const getID = (rs: RootState) => rs.winds[window].navigation.tab;
        const getTabInstance = (rs: RootState) => rs.winds[window].tabInstances;

        const getSpace = createSelector(getID, getTabInstance, (id, tabData) =>
          Space.fromInstance(id, tabData[id])
        );

        return createSelector(getI18n, getSpace, (i18n, sp) => {
          const nativeWindow = getNativeWindow(store.getState(), window);
          if (nativeWindow && !nativeWindow.isDestroyed()) {
            const label = t(i18n, sp.label());
            let title: string;
            if (label) {
              title = `${label} - ${app.getName()}`;
            } else {
              title = `${app.getName()}`;
            }
            nativeWindow.setTitle(title);
          }
        });
      },
    });
  }
  return watcher;
}
