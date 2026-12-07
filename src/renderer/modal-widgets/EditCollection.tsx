import { actions } from "common/actions";
import { getErrorMessage } from "common/butlerd/errors";
import * as messages from "common/butlerd/messages";
import { ModalWidgetProps } from "common/modals";
import {
  EditCollectionParams,
  EditCollectionResponse,
} from "common/modals/types";
import { ambientWind } from "common/util/navigation";
import { transparentize } from "polished";
import React, { useState } from "react";
import Button from "renderer/basics/Button";
import Input from "renderer/basics/Input";
import Checkbox from "renderer/basics/Checkbox";
import Filler from "renderer/basics/Filler";
import LoadingCircle from "renderer/basics/LoadingCircle";
import { rcall } from "renderer/butlerd/rcall";
import { doAsync } from "renderer/helpers/doAsync";
import { useAppDispatch, useAppSelector } from "renderer/hooks/redux";
import { closeModal, setModalUnclosable } from "renderer/helpers/modal";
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

  input[type="text"] {
    width: 100%;
    margin: 0;
  }
`;

const Field = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;

  .label {
    color: ${(props) => props.theme.secondaryText};
    font-size: ${(props) => props.theme.fontSizes.smaller};
  }
`;

const CheckRow = styled.label`
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 10px;
  cursor: pointer;

  .text {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .hint {
    color: ${(props) => props.theme.secondaryText};
    font-size: ${(props) => props.theme.fontSizes.small};
  }
`;

const SaveError = styled.div`
  padding: 10px 14px;
  border-radius: 4px;
  background: ${(props) => transparentize(0.88, props.theme.error)};
  border: 1px solid ${(props) => transparentize(0.65, props.theme.error)};
  line-height: 1.45;
`;

const Footer = styled(ModalButtons)`
  gap: 8px;

  .delete {
    min-width: 0;
    padding-left: 0;
    color: ${(props) => props.theme.secondaryText};

    &:hover:not(:disabled) {
      color: ${(props) => props.theme.error};
    }
  }
`;

type Props = ModalWidgetProps<EditCollectionParams, EditCollectionResponse>;

const EditCollection = ({ modal }: Props) => {
  const dispatch = useAppDispatch();
  const profileId = useAppSelector((rs) => rs.profile.profile?.id);
  // no collection means the dialog creates one
  const { collection, tab } = modal.widgetParams;

  const [title, setTitle] = useState(collection?.title ?? "");
  const [isPrivate, setIsPrivate] = useState(collection?.private ?? false);
  const [saving, setSavingState] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const trimmedTitle = title.trim();
  const canSave =
    trimmedTitle !== "" &&
    (!collection ||
      trimmedTitle !== collection.title ||
      isPrivate !== !!collection.private);

  // the dialog can't be closed while a save is on its way
  const setSaving = (saving: boolean, saveError: string | null = null) => {
    setSavingState(saving);
    setSaveError(saveError);
    setModalUnclosable(dispatch, modal, saving);
  };

  const onSave = () => {
    if (!profileId) {
      return;
    }

    setSaving(true);
    doAsync(async () => {
      try {
        if (collection) {
          await rcall(messages.CollectionsUpdate, {
            profileId,
            collectionId: collection.id,
            title: trimmedTitle !== collection.title ? trimmedTitle : undefined,
            private: isPrivate !== !!collection.private ? isPrivate : undefined,
          });
        } else {
          await rcall(messages.CollectionsCreate, {
            profileId,
            title: trimmedTitle,
            private: isPrivate,
          });
        }
      } catch (e) {
        setSaving(false, getErrorMessage(e));
        return;
      }
      dispatch(actions.collectionsChanged({}));
      setSaving(false);
      closeModal(dispatch, modal);
    });
  };

  const onDelete = () => {
    if (!collection) {
      return;
    }
    dispatch(
      actions.closeModal({
        wind: ambientWind(),
        id: modal.id,
        action: actions.requestCollectionDelete({
          collectionId: collection.id,
          tab,
        }),
      })
    );
  };

  return (
    <Container>
      <Field>
        <span className="label">{T(["collection.edit.title_label"])}</span>
        <Input
          type="text"
          value={title}
          onChange={(ev) => setTitle(ev.target.value)}
          onKeyDown={(ev) => {
            if (ev.key === "Enter" && canSave && !saving) {
              ev.preventDefault();
              onSave();
            }
          }}
          disabled={saving}
          autoFocus
        />
      </Field>

      <CheckRow>
        <Checkbox
          checked={isPrivate}
          onChange={(ev) => setIsPrivate(ev.target.checked)}
          disabled={saving}
        />
        <span className="text">
          <span>{T(["collection.dialog.private"])}</span>
          <span className="hint">{T(["collection.edit.private_hint"])}</span>
        </span>
      </CheckRow>

      {saveError ? (
        <SaveError>
          {T(["collection.edit.save_failed", { message: saveError }])}
        </SaveError>
      ) : null}

      <Footer>
        {collection ? (
          <Button
            className="delete"
            translucent
            onClick={onDelete}
            disabled={saving}
          >
            {T(["collection.edit.delete"])}
          </Button>
        ) : null}
        <Filler />
        <Button onClick={() => closeModal(dispatch, modal)} disabled={saving}>
          {T(["prompt.action.cancel"])}
        </Button>
        <Button primary onClick={onSave} disabled={saving || !canSave}>
          {saving ? <LoadingCircle progress={-1} /> : null}
          {T(["prompt.action.save"])}
        </Button>
      </Footer>
    </Container>
  );
};

export default EditCollection;
