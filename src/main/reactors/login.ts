import { getErrorStack, toPlainError } from "common/butlerd/errors";
import { actions } from "common/actions";
import { hookLogging } from "common/butlerd/utils";
import * as messages from "common/butlerd/messages";
import { Profile } from "common/butlerd/messages";
import urls from "common/constants/urls";
import { Store } from "common/types";
import { partitionForUser } from "common/util/partition-for-user";
import { Watcher } from "common/util/watcher";
import { mcall } from "main/butlerd/mcall";
import { mainLogger } from "main/logger";
import modals from "main/modals";
import { promisedModal } from "main/reactors/modals";
import { restoreTabs, saveTabs } from "main/reactors/tab-save";
import { registerItchProtocol } from "main/net/register-itch-protocol";
import { session } from "electron";
import { elapsed } from "common/format/datetime";
import { t } from "common/format/t";
import { withTimeout } from "common/helpers/with-timeout";
import uuidv4 from "common/util/uuid";
import crypto from "crypto";
import env from "main/env";

const logger = mainLogger.child(__filename);
const LOGIN_TIMEOUT = 5 * 1000; // 5 seconds

// State for OAuth PKCE flow
let oauthState: string | null = null;
let codeVerifier: string | null = null;
// the user backed out, the browser tab may still answer
let oauthCancelled = false;

function abandonOAuthLogin() {
  oauthCancelled = true;
  oauthState = null;
  codeVerifier = null;
}

function noPendingLoginError(store: Store): Error {
  return new Error(
    t(store.getState().i18n, [
      "login.oauth.error.no_pending_login",
      {
        // a callback that launched the app can get here before locales load
        defaultValue: "This login request has expired. Start the login again.",
      },
    ])
  );
}

const OAUTH_CLIENT_ID = "85252daf268d27fbefac93e1ac462bfd";
const OAUTH_REDIRECT_URI = "itch://oauth-callback";
const OAUTH_SCOPE = "itch";

// PKCE helper functions
function base64UrlEncode(buffer: Buffer): string {
  return buffer
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function generateCodeVerifier(): string {
  return base64UrlEncode(crypto.randomBytes(32));
}

function generateCodeChallenge(verifier: string): string {
  const hash = crypto.createHash("sha256").update(verifier).digest();
  return base64UrlEncode(hash);
}

async function exchangeOAuthCode(store: Store, code: string): Promise<boolean> {
  if (!codeVerifier) {
    logger.error("No code verifier available for OAuth exchange");
    store.dispatch(
      actions.loginFailed({
        error: noPendingLoginError(store),
      })
    );
    return false;
  }

  // Store verifier locally and clear state
  const verifier = codeVerifier;
  oauthState = null;
  codeVerifier = null;

  store.dispatch(actions.attemptLogin({}));

  try {
    const { profile, cookie } = await withTimeout(
      "OAuth code exchange",
      LOGIN_TIMEOUT,
      mcall(messages.ProfileLoginWithOAuthCode, {
        code,
        codeVerifier: verifier,
        redirectUri: OAUTH_REDIRECT_URI,
        clientId: OAUTH_CLIENT_ID,
      })
    );
    logger.debug(`OAuth code exchange succeeded`);

    if (cookie) {
      try {
        logger.info(`Setting cookies...`);
        await setCookie(profile, cookie);
      } catch (e) {
        logger.error(`Could not set cookie: ${getErrorStack(e)}`);
      }
    }

    await loginSucceeded(store, profile);
    return true;
  } catch (e) {
    logger.error(`OAuth code exchange failed: ${getErrorStack(e)}`);
    store.dispatch(actions.loginFailed({ error: toPlainError(e) }));
    return false;
  }
}

export default function (watcher: Watcher) {
  watcher.on(actions.initiateOAuthLogin, async (store, action) => {
    logger.info("Initiating OAuth login with PKCE...");

    // Generate PKCE credentials
    oauthCancelled = false;
    oauthState = uuidv4();
    codeVerifier = generateCodeVerifier();
    const codeChallenge = generateCodeChallenge(codeVerifier);

    const params = new URLSearchParams();
    params.append("client_id", OAUTH_CLIENT_ID);
    params.append("scope", OAUTH_SCOPE);
    params.append("redirect_uri", OAUTH_REDIRECT_URI);
    params.append("state", oauthState);
    params.append("response_type", "code");
    params.append("code_challenge", codeChallenge);
    params.append("code_challenge_method", "S256");
    if (env.appName !== "itch") {
      params.append("app_name", env.appName);
    }

    const loginUrl = `${urls.itchio}/user/oauth?${params.toString()}`;
    logger.info(`Opening OAuth URL: ${loginUrl}`);
    store.dispatch(actions.oauthURLGenerated({ url: loginUrl }));
    store.dispatch(actions.openInExternalBrowser({ url: loginUrl }));
  });

  watcher.on(actions.cancelOAuthLogin, async () => {
    logger.info("OAuth login cancelled");
    abandonOAuthLogin();
  });

  watcher.on(actions.handleOAuthCallback, async (store, action) => {
    const { code, state } = action.payload;
    logger.info("Handling OAuth callback...");

    if (oauthCancelled) {
      logger.warn("OAuth callback for a cancelled login, ignoring");
      return;
    }

    if (state !== oauthState) {
      logger.error(
        `OAuth state mismatch! Expected ${oauthState}, got ${state}`
      );
      store.dispatch(
        actions.loginFailed({
          error: noPendingLoginError(store),
        })
      );
      return;
    }

    logger.info("OAuth state verified. Exchanging code for profile...");
    await exchangeOAuthCode(store, code);
  });

  watcher.on(actions.submitOAuthCode, async (store, action) => {
    const { code } = action.payload;
    logger.info("Manual OAuth code entry...");
    await exchangeOAuthCode(store, code);
  });

  watcher.on(actions.loginWithPassword, async (store, action) => {
    const { username, password } = action.payload;

    logger.info(`Attempting password login for user ${username}`);
    store.dispatch(actions.attemptLogin({}));

    try {
      // integration tests for the integration test goddess
      if (username === "#api-key") {
        logger.info(`Doing direct API key login...`);
        const { profile } = await withTimeout(
          "API key login",
          LOGIN_TIMEOUT,
          mcall(messages.ProfileLoginWithAPIKey, {
            apiKey: password,
          })
        );
        logger.debug(`ProfileLoginWithAPIKey call succeeded`);
        await loginSucceeded(store, profile);
        return;
      }

      logger.info(`Doing username/password login...`);
      const { profile, cookie } = await mcall(
        messages.ProfileLoginWithPassword,
        {
          username,
          password,
        },
        (client) => {
          logger.debug(`Setting up handlers for TOTP`);
          client.onRequest(messages.ProfileRequestCaptcha, async () => {
            // captcha support was removed; steer the user to OAuth
            logger.info(`Captcha requested, aborting password login`);
            await promisedModal(
              store,
              modals.naked.make({
                wind: "root",
                title: ["login.captcha_unsupported.title"],
                message: ["login.captcha_unsupported.message"],
                detail: ["login.captcha_unsupported.detail"],
                buttons: ["ok"],
                widgetParams: null,
              })
            );
            return { recaptchaResponse: "" };
          });

          client.onRequest(messages.ProfileRequestTOTP, async () => {
            logger.info(`Showing TOTP`);
            const modalRes = await promisedModal(
              store,
              modals.twoFactorInput.make({
                wind: "root",
                title: ["login.two_factor.title"],
                message: "",
                widgetParams: {
                  username,
                },
              })
            );

            if (modalRes) {
              logger.info(`TOTP answered`);
              return { code: modalRes.totpCode };
            } else {
              // abort
              logger.info(`TOTP cancelled`);
              return { code: null };
            }
          });
        }
      );

      if (cookie) {
        try {
          logger.info(`Setting cookies...`);
          await setCookie(profile, cookie);
        } catch (e) {
          logger.error(`Could not set cookie: ${getErrorStack(e)}`);
        }
      }

      await loginSucceeded(store, profile);
    } catch (e) {
      logger.error(`Password login failed: ${getErrorStack(e)}`);
      store.dispatch(actions.loginFailed({ username, error: toPlainError(e) }));
    }
  });

  watcher.on(actions.useSavedLoginById, async (store, action) => {
    const { profileId } = action.payload;
    if (store.getState().profile.profile) {
      // never switch an already active profile
      return;
    }
    logger.info(`Startup profile ${profileId} requested, attempting login`);
    try {
      const { profiles } = await mcall(messages.ProfileList, {});
      const profile = (profiles ?? []).find((p) => p.id === profileId);
      if (!profile) {
        logger.warn(`No saved profile ${profileId}, showing the gate instead`);
        return;
      }
      store.dispatch(actions.useSavedLogin({ profile }));
    } catch (e) {
      logger.warn(`Could not look up saved profiles: ${getErrorStack(e)}`);
    }
  });

  watcher.on(actions.useSavedLogin, async (store, action) => {
    const profileId = action.payload.profile.id;
    logger.info(`Attempting saved login for profile ${profileId}`);
    store.dispatch(actions.attemptLogin({}));

    try {
      const { profile } = await withTimeout(
        "Saved login",
        LOGIN_TIMEOUT,
        mcall(
          messages.ProfileUseSavedLogin,
          {
            profileId,
          },
          (convo) => {
            hookLogging(convo, logger);
          }
        )
      );
      logger.info(`Saved login succeeded!`);
      await loginSucceeded(store, profile);
    } catch (e) {
      // TODO: handle offline login
      const originalProfile = action.payload.profile;
      store.dispatch(
        actions.loginFailed({
          username: originalProfile.user.username,
          error: toPlainError(e),
        })
      );
    }
  });

  watcher.on(actions.requestLogout, async (store, action) => {
    await saveTabs(store);
    store.dispatch(actions.loggedOut({}));
  });
}

const YEAR_IN_SECONDS =
  365.25 /* days */ * 24 /* hours */ * 60 /* minutes */ * 60; /* seconds */

async function setCookie(profile: Profile, cookie: { [key: string]: string }) {
  const partition = partitionForUser(String(profile.user.id));
  // options only apply the first time a partition is opened, and on a
  // fresh login that's here
  const session = require("electron").session.fromPartition(partition, {
    cache: true,
  });

  for (const name of Object.keys(cookie)) {
    const value = cookie[name];
    const epoch = Date.now() * 0.001;
    const parsed = new URL(urls.itchio);
    const opts = {
      name,
      value: encodeURIComponent(value),
      url: `${parsed.protocol}//${parsed.hostname}`,
      domain: "." + parsed.hostname,
      secure: parsed.protocol === "https:",
      httpOnly: true,
      expirationDate: epoch + YEAR_IN_SECONDS, // have it valid for a year
    };
    try {
      await session.cookies.set(opts);
    } catch (error) {
      logger.error(`Cookie error: ${JSON.stringify(error)}`);
      throw error;
    }
  }
}

async function loginSucceeded(store: Store, profile: Profile) {
  logger.info(`Login succeeded, setting up session`);
  // approving in the browser later must not replace this login
  abandonOAuthLogin();
  try {
    const userId = profile.id;
    const partition = partitionForUser(String(userId));
    const customSession = session.fromPartition(partition, { cache: true });
    logger.info(`Registering itch protocol for session ${partition}`);
    registerItchProtocol(store, customSession);
  } catch (e) {
    logger.warn(
      `Could not register itch protocol for session: ${getErrorStack(e)}`
    );
  }

  try {
    logger.info(`Restoring tabs...`);
    await restoreTabs(store, profile);
  } catch (e) {
    logger.warn(`Could not restore tabs: ${getErrorStack(e)}`);
  }

  logger.info(`Dispatching login succeeded`);
  store.dispatch(actions.loginSucceeded({ profile }));

  try {
    logger.info(`Fetching owned keys...`);
    let t1 = Date.now();
    await mcall(
      messages.FetchProfileOwnedKeys,
      {
        profileId: profile.id,
        fresh: true,
        limit: 1,
      },
      (convo) => {
        hookLogging(convo, logger);
      }
    );
    let t2 = Date.now();
    logger.info(`Fetched owned keys in ${elapsed(t1, t2)}`);
    store.dispatch(actions.ownedKeysFetched({}));
  } catch (e) {
    logger.warn(`In initial owned keys fetch: ${getErrorStack(e)}`);
  }
}
