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
import styled, * as styles from "renderer/styles";
import { T } from "renderer/t";

const ErrorDiv = styled.div.withConfig({
  displayName: "ErrorDiv",
})`
  width: var(--control-width);

  .header {
    text-align: center;
  }

  .icon {
    margin-right: 8px;
  }

  color: ${(props) => props.theme.error};
`;

const PasswordContainer = styled.div.withConfig({
  displayName: "PasswordContainer",
})`
  position: relative;
  width: 100%;
`;

const RevealButton = styled(IconButton).withConfig({
  displayName: "RevealButton",
})`
  position: absolute;
  right: 8px;
  top: 0;
  height: 100%;
  font-size: 20px;

  .icon {
    color: ${(props) => props.theme.ternaryText} !important;
  }

  &.passwordShown {
    .icon {
      color: ${(props) => props.theme.accent} !important;
    }
  }
`;

const ManualCodeSection = styled.div.withConfig({
  displayName: "ManualCodeSection",
})`
  width: var(--control-width);
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 0.5em;
  text-align: center;

  p {
    margin: 0;
    color: ${(props) => props.theme.secondaryText};
  }

  p.hint {
    font-size: 90%;
  }

  #manual-code {
    margin: 0;
  }
`;

const OAuthURLSection = styled.div.withConfig({
  displayName: "OAuthURLSection",
})`
  width: var(--control-width);

  details {
    summary {
      cursor: pointer;
      font-size: 90%;
      color: ${(props) => props.theme.ternaryText};
      text-align: center;
      padding: 4px 0;
      user-select: none;

      &:hover {
        color: ${(props) => props.theme.secondaryText};
      }
    }

    &[open] {
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 4px;
      padding: 8px;
    }
  }

  .url-row {
    display: flex;
    align-items: center;
    gap: 0;
    margin-top: 4px;
  }

  #oauth-url {
    flex: 1;
    min-width: 0;
    font-size: 12px;
    margin: 0;
    color: ${(props) => props.theme.secondaryText};
  }
`;

const Form = styled.form.withConfig({
  displayName: "Form",
})`
  --control-width: 380px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1em;

  label {
    width: var(--control-width);
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.35em;

    span {
      margin: 0 4px;
      color: ${(props) => props.theme.secondaryText};
      font-size: 90%;
    }
  }

  #login-password {
    padding-right: 35px;
  }

  input {
    ${styles.heavyInput};
    font-size: ${(props) => props.theme.fontSizes.large};
    width: 100%;
  }

  .login-button {
    width: var(--control-width);
  }
`;

const LoginError = () => {
  const error = useAppSelector((rs) => rs.profile.login.error);
  if (!error) {
    return null;
  }

  return (
    <ErrorDiv>
      <div className="header">
        <Icon icon="error" />
        {T(formatError(error, "login"))}
      </div>
    </ErrorDiv>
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
      <Form onSubmit={onSubmit}>
        <LoginError />
        {pending ? (
          <ManualCodeSection>
            <p>{T(["login.oauth.browser_opened"])}</p>
            {oauthURL ? (
              <OAuthURLSection>
                <details>
                  <summary>{T(["login.oauth.browser_not_opened"])}</summary>
                  <div className="url-row">
                    <input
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
              </OAuthURLSection>
            ) : null}
            <p className="hint">{T(["login.oauth.paste_code"])}</p>
            <input
              id="manual-code"
              type="text"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              autoFocus
            />
            <Button
              id="manual-code-submit"
              className="login-button"
              type="submit"
              fat
              primary
              disabled={!manualCode.trim()}
              label={T(["login.action.login"])}
            />
          </ManualCodeSection>
        ) : (
          <Button
            id="oauth-login-button"
            className="login-button"
            onClick={initiate}
            fat
            primary
            label={T(["login.action.login_with_itchio"])}
            icon="itchio"
          />
        )}
      </Form>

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
      <Form onSubmit={onSubmit}>
        <LoginError />
        <label>
          {T(["login.field.username"])}
          <input
            id="login-username"
            ref={username}
            type="text"
            defaultValue={lastUsername}
            autoFocus={!lastUsername}
          />
        </label>
        <label>
          {T(["login.field.password"])}
          <PasswordContainer>
            <input
              id="login-password"
              ref={password}
              type={passwordShown ? "text" : "password"}
              autoFocus={!!lastUsername}
            />
            <RevealButton
              onMouseDown={togglePasswordReveal}
              icon={passwordShown ? "visibility" : "visibility_off"}
              hint={
                passwordShown
                  ? ["login.action.hide_password"]
                  : ["login.action.reveal_password"]
              }
              className={classNames({ passwordShown })}
              hintPosition="top"
            />
          </PasswordContainer>
        </label>
        <Button
          id="login-button"
          className="login-button"
          type="submit"
          fat
          primary
          label={T(["login.action.login"])}
        />
      </Form>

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
