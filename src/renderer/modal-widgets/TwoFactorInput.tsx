import urls from "common/constants/urls";
import { ModalWidgetProps } from "common/modals";
import {
  TwoFactorInputParams,
  TwoFactorInputResponse,
} from "common/modals/types";
import React, { useRef, useState } from "react";
import { ModalWidgetDiv } from "renderer/modal-widgets/styles";
import { T } from "renderer/t";
import styled from "renderer/styles";
import { useAppDispatch } from "renderer/hooks/redux";
import { actions } from "common/actions";
import { ambientWind } from "common/util/navigation";
import { ModalButtons } from "renderer/basics/modal-styles";
import Button from "renderer/basics/Button";

const CodeInput = styled.input`
  font-size: 36px !important;
  width: 6em !important;
  font-weight: bold;
  text-align: center;
  letter-spacing: 0.2em;
`;

const CodeInputContainer = styled.div`
  width: 100%;
  text-align: center;
`;

const CODE_LENGTH = 6;
const CODE_MIN_LENGTH = CODE_LENGTH;
const CODE_MAX_LENGTH = CODE_LENGTH;

type Props = ModalWidgetProps<TwoFactorInputParams, TwoFactorInputResponse>;

const TwoFactorInput = ({ modal, updatePayload }: Props) => {
  const dispatch = useAppDispatch();
  const [valid, setValid] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const { username } = modal.widgetParams;

  const onChange = () => {
    if (!input.current) {
      return;
    }
    setValid(input.current.value.length === CODE_LENGTH);
    updatePayload({ totpCode: input.current.value });
  };

  const onContinue = () => {
    if (!valid || !input.current) {
      return;
    }
    const response: TwoFactorInputResponse = {
      totpCode: input.current.value,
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
          ref={input}
          type="number"
          minLength={CODE_MIN_LENGTH}
          maxLength={CODE_MAX_LENGTH}
          onKeyDown={(ev) => {
            if (ev.key === "Enter") {
              ev.preventDefault();
              onContinue();
            }
          }}
          onKeyUp={onChange}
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
