import classNames from "classnames";
import { actions } from "common/actions";
import urls from "common/constants/urls";
import { formatError } from "common/format/errors";
import React, { useRef, useState } from "react";
import Button from "renderer/basics/Button";
import Icon from "renderer/basics/Icon";
import IconButton from "renderer/basics/IconButton";
import Link from "renderer/basics/Link";
import { useAppDispatch, useAppSelector } from "renderer/hooks/redux";
import { Links } from "renderer/scenes/GateScene/styles";
import shared from "renderer/shared.module.css";
import { T } from "renderer/t";
import styles from "./LoginForm.module.css";

const LoginError = () => {
  const error = useAppSelector((rs) => rs.profile.login.error);
  if (!error) {
    return null;
  }

  return (
    <div className={styles.error}>
      <div className={styles.header}>
        <Icon icon="error" />
        {T(formatError(error, "login"))}
      </div>
    </div>
  );
};

interface FormProps {
  showSaved: () => void;
  /** switches between the itch.io login and the password login */
  onSwitch: () => void;
}

const OAuthForm = ({ showSaved, onSwitch }: FormProps) => {
  const dispatch = useAppDispatch();
  const oauthURL = useAppSelector((rs) => rs.profile.login.oauthURL);
  const [pending, setPending] = useState(false);
  const [manualCode, setManualCode] = useState("");

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const code = manualCode.trim();
    if (code) {
      dispatch(actions.submitOAuthCode({ code }));
    }
  };

  const initiate = () => {
    setPending(true);
    setManualCode("");
    dispatch(actions.initiateOAuthLogin({}));
  };

  const cancel = () => {
    setPending(false);
    setManualCode("");
    dispatch(actions.cancelOAuthLogin({}));
  };

  return (
    <>
      <form className={styles.form} onSubmit={onSubmit}>
        <LoginError />
        {pending ? (
          <div className={styles.manualCodeSection}>
            <p>{T(["login.oauth.browser_opened"])}</p>
            {oauthURL ? (
              <div className={styles.oauthUrlSection}>
                <details>
                  <summary>{T(["login.oauth.browser_not_opened"])}</summary>
                  <div className={styles.urlRow}>
                    <input
                      className={shared.heavyInput}
                      id="oauth-url"
                      type="text"
                      value={oauthURL}
                      readOnly
                      onFocus={(e) => e.target.select()}
                    />
                    <IconButton
                      icon="copy"
                      hint={["login.oauth.copy_url"]}
                      onClick={() =>
                        dispatch(actions.copyToClipboard({ text: oauthURL }))
                      }
                    />
                  </div>
                </details>
              </div>
            ) : null}
            <p className={styles.hint}>{T(["login.oauth.paste_code"])}</p>
            <input
              className={shared.heavyInput}
              id="manual-code"
              type="text"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              autoFocus
            />
            <Button
              id="manual-code-submit"
              className={styles.loginButton}
              type="submit"
              fat
              primary
              disabled={!manualCode.trim()}
              label={T(["login.action.login"])}
            />
          </div>
        ) : (
          <Button
            id="oauth-login-button"
            className={styles.loginButton}
            onClick={initiate}
            fat
            primary
            label={T(["login.action.login_with_itchio"])}
            icon="itchio"
          />
        )}
      </form>

      <Links>
        {pending ? (
          <Link label={T(["prompt.action.cancel"])} onClick={cancel} />
        ) : (
          <Link
            id="show-password-login"
            label={T(["login.action.login_with_password"])}
            onClick={onSwitch}
          />
        )}
        <span>{" · "}</span>
        <Link
          label={T(["login.action.show_saved_logins"])}
          onClick={showSaved}
        />
      </Links>
    </>
  );
};

const PasswordForm = ({ showSaved, onSwitch }: FormProps) => {
  const dispatch = useAppDispatch();
  const lastUsername = useAppSelector((rs) => rs.profile.login.lastUsername);
  const [passwordShown, setPasswordShown] = useState(false);
  const username = useRef<HTMLInputElement>(null);
  const password = useRef<HTMLInputElement>(null);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.current || !password.current) {
      return;
    }
    dispatch(
      actions.loginWithPassword({
        username: username.current.value,
        password: password.current.value,
      })
    );
  };

  const togglePasswordReveal = (ev: React.MouseEvent<HTMLElement>) => {
    ev.preventDefault();
    setPasswordShown((shown) => !shown);
  };

  return (
    <>
      <form className={styles.form} onSubmit={onSubmit}>
        <LoginError />
        <label>
          {T(["login.field.username"])}
          <input
            className={shared.heavyInput}
            id="login-username"
            ref={username}
            type="text"
            defaultValue={lastUsername}
            autoFocus={!lastUsername}
          />
        </label>
        <label>
          {T(["login.field.password"])}
          <div className={styles.passwordContainer}>
            <input
              className={shared.heavyInput}
              id="login-password"
              ref={password}
              type={passwordShown ? "text" : "password"}
              autoFocus={!!lastUsername}
            />
            <IconButton
              onMouseDown={togglePasswordReveal}
              icon={passwordShown ? "visibility" : "visibility_off"}
              hint={
                passwordShown
                  ? ["login.action.hide_password"]
                  : ["login.action.reveal_password"]
              }
              className={classNames(
                styles.revealButton,
                passwordShown && styles.passwordShown
              )}
              hintPosition="top"
            />
          </div>
        </label>
        <Button
          id="login-button"
          className={styles.loginButton}
          type="submit"
          fat
          primary
          label={T(["login.action.login"])}
        />
      </form>

      <Links>
        <Link label={T(["prompt.action.back"])} onClick={onSwitch} />
        <span>{" · "}</span>
        <Link
          label={T(["login.action.register"])}
          onClick={() =>
            dispatch(
              actions.openInExternalBrowser({ url: urls.accountRegister })
            )
          }
        />
        <span>{" · "}</span>
        <Link
          label={T(["login.action.reset_password"])}
          onClick={() =>
            dispatch(
              actions.openInExternalBrowser({
                url: urls.accountForgotPassword,
              })
            )
          }
        />
        <span>{" · "}</span>
        <Link
          label={T(["login.action.show_saved_logins"])}
          onClick={showSaved}
        />
      </Links>
    </>
  );
};

interface Props {
  showSaved: () => void;
  showLegacy: boolean;
  setShowLegacy: (showLegacy: boolean) => void;
}

const LoginForm = ({ showSaved, showLegacy, setShowLegacy }: Props) => {
  return showLegacy ? (
    <PasswordForm showSaved={showSaved} onSwitch={() => setShowLegacy(false)} />
  ) : (
    <OAuthForm showSaved={showSaved} onSwitch={() => setShowLegacy(true)} />
  );
};

export default LoginForm;
