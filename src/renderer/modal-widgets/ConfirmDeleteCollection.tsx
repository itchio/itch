import { actions } from "common/actions";
import { ModalWidgetProps } from "common/modals";
import {
  ConfirmDeleteCollectionParams,
  ConfirmDeleteCollectionResponse,
} from "common/modals/types";
import { ambientWind } from "common/util/navigation";
import React, { useState } from "react";
import Button from "renderer/basics/Button";
import Checkbox from "renderer/basics/Checkbox";
import Filler from "renderer/basics/Filler";
import { useAppDispatch } from "renderer/hooks/redux";
import { ModalButtons } from "renderer/basics/modal-styles";
import { ModalWidgetDiv } from "renderer/modal-widgets/styles";
import styled from "renderer/styles";
import { T } from "renderer/t";

const Container = styled(ModalWidgetDiv)`
  display: flex;
  flex-direction: column;
  gap: 18px;
  width: 600px;
  padding: 20px;
  line-height: 1.4;
`;

const CheckRow = styled.label`
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 10px;
  cursor: pointer;
`;

const Footer = styled(ModalButtons)`
  gap: 8px;
`;

type Props = ModalWidgetProps<
  ConfirmDeleteCollectionParams,
  ConfirmDeleteCollectionResponse
>;

const ConfirmDeleteCollection = ({ modal }: Props) => {
  const dispatch = useAppDispatch();
  const [confirmed, setConfirmed] = useState(false);
  const { collection, tab } = modal.widgetParams;

  const onCancel = () => {
    dispatch(actions.closeModal({ wind: ambientWind(), id: modal.id }));
  };

  const onDelete = () => {
    dispatch(
      actions.closeModal({
        wind: ambientWind(),
        id: modal.id,
        action: actions.deleteCollection({ collectionId: collection.id, tab }),
      })
    );
  };

  return (
    <Container>
      <p>
        {T(["prompt.delete_collection.message", { title: collection.title }])}
      </p>
      <CheckRow>
        <Checkbox
          checked={confirmed}
          onChange={(ev) => setConfirmed(ev.target.checked)}
        />
        <span>{T(["prompt.delete_collection.understand"])}</span>
      </CheckRow>
      <Footer>
        <Filler />
        <Button onClick={onCancel}>{T(["prompt.action.cancel"])}</Button>
        <Button icon="delete" disabled={!confirmed} onClick={onDelete}>
          {T(["prompt.delete_collection.confirm"])}
        </Button>
      </Footer>
    </Container>
  );
};

export default ConfirmDeleteCollection;
