import urls from "common/constants/urls";
import { ModalWidgetProps } from "common/modals";
import {
  TwoFactorInputParams,
  TwoFactorInputResponse,
} from "common/modals/types";
import React, { useState } from "react";
import { ModalWidgetDiv } from "renderer/modal-widgets/styles";
import { T } from "renderer/t";
import styled from "renderer/styles";
import { useAppDispatch } from "renderer/hooks/redux";
import { actions } from "common/actions";
import { ambientWind } from "common/util/navigation";
import { ModalButtons } from "renderer/basics/modal-styles";
import Input from "renderer/basics/Input";
import Button from "renderer/basics/Button";

const CodeInput = styled(Input)`
  font-size: 36px;
  width: 6em;
  font-weight: bold;
  text-align: center;
  letter-spacing: 0.2em;
`;

const CodeInputContainer = styled.div`
  width: 100%;
  text-align: center;
`;

const CODE_LENGTH = 6;

type Props = ModalWidgetProps<TwoFactorInputParams, TwoFactorInputResponse>;

const TwoFactorInput = ({ modal, updatePayload }: Props) => {
  const dispatch = useAppDispatch();
  const [code, setCode] = useState("");
  const { username } = modal.widgetParams;
  const valid = code.length === CODE_LENGTH;

  const onChange = (ev: React.ChangeEvent<HTMLInputElement>) => {
    const code = ev.currentTarget.value
      .replace(/\D/g, "")
      .slice(0, CODE_LENGTH);
    setCode(code);
    updatePayload({ totpCode: code });
  };

  const onContinue = () => {
    if (!valid) {
      return;
    }
    const response: TwoFactorInputResponse = {
      totpCode: code,
    };
    dispatch(
      actions.closeModal({
        wind: ambientWind(),
        id: modal.id,
        action: actions.modalResponse(response),
      })
    );
  };

  return (
    <ModalWidgetDiv>
      <p>
        <strong>{T(["login.two_factor.as_user", { username }])}</strong>
      </p>

      <p>{T(["login.two_factor.enter_code"])}</p>

      <CodeInputContainer>
        <CodeInput
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          value={code}
          onKeyDown={(ev) => {
            if (ev.key === "Enter") {
              ev.preventDefault();
              onContinue();
            }
          }}
          onChange={onChange}
          autoFocus
        />
      </CodeInputContainer>

      <p>
        <a target="_blank" href={urls.twoFactorHelp}>
          {T(["login.two_factor.learn_more"])}
        </a>
      </p>

      <ModalButtons>
        <Button disabled={!valid} onClick={onContinue}>
          {T(["prompt.action.continue"])}
        </Button>
      </ModalButtons>
    </ModalWidgetDiv>
  );
};

export default TwoFactorInput;
