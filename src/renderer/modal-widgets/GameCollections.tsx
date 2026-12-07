import { actions } from "common/actions";
import { getErrorMessage } from "common/butlerd/errors";
import * as messages from "common/butlerd/messages";
import { Collection } from "common/butlerd/messages";
import { ModalWidgetProps } from "common/modals";
import {
  GameCollectionsParams,
  GameCollectionsResponse,
} from "common/modals/types";
import { transparentize } from "polished";
import React, { useEffect, useRef, useState } from "react";
import Button from "renderer/basics/Button";
import Input from "renderer/basics/Input";
import Checkbox from "renderer/basics/Checkbox";
import { GameCover } from "renderer/basics/Cover";
import ErrorState from "renderer/basics/ErrorState";
import Filler from "renderer/basics/Filler";
import Icon from "renderer/basics/Icon";
import LoadingCircle from "renderer/basics/LoadingCircle";
import { rcall } from "renderer/butlerd/rcall";
import { doAsync } from "renderer/helpers/doAsync";
import { useAppDispatch, useAppSelector } from "renderer/hooks/redux";
import { closeModal, setModalUnclosable } from "renderer/helpers/modal";
import { ModalButtons } from "renderer/basics/modal-styles";
import { ModalWidgetDiv } from "renderer/modal-widgets/styles";
import styled from "renderer/styles";
import { T, TString } from "renderer/t";
import { useIntl } from "react-intl";

const Container = styled(ModalWidgetDiv)`
  display: flex;
  flex-direction: column;
  width: 600px;
  padding: 0;
  overflow: hidden;

  input[type="text"] {
    width: 100%;
    margin: 0;
    padding-left: 36px;
  }
`;

const GameRow = styled.div`
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 14px;
  padding: 20px 20px 0 20px;

  .cover {
    width: 84px;
    flex-shrink: 0;
  }
`;

const GameInfo = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;

  .title {
    font-size: ${(props) => props.theme.fontSizes.larger};
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .intro {
    font-size: ${(props) => props.theme.fontSizes.smaller};
    color: ${(props) => props.theme.secondaryText};
  }
`;

const FilterRow = styled.div`
  position: relative;
  display: flex;
  align-items: center;
  margin: 16px 20px 0 20px;

  .icon {
    position: absolute;
    left: 12px;
    color: ${(props) => props.theme.inputPlaceholder};
    pointer-events: none;
  }
`;

const List = styled.div`
  height: 300px;
  overflow-y: auto;
  margin: 12px 8px 0 8px;
  padding-right: 4px;
  display: flex;
  flex-direction: column;
  gap: 2px;
`;

const Row = styled.label`
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border-radius: 12px;
  cursor: pointer;

  &:hover {
    background: rgba(255, 255, 255, 0.045);
  }

  &.disabled {
    cursor: default;
    opacity: 0.6;
  }
`;

const RowText = styled.span`
  flex-grow: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;

  .title {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .meta {
    font-size: ${(props) => props.theme.fontSizes.small};
    color: ${(props) => props.theme.secondaryText};
  }
`;

const NewGroup = styled.div`
  display: flex;
  flex-direction: column;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.045);

  ${Row}:hover {
    background: none;
  }
`;

const PrivateRow = styled.label`
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 10px;
  padding: 0 12px 10px 40px;
  cursor: pointer;
  color: ${(props) => props.theme.secondaryText};
  font-size: ${(props) => props.theme.fontSizes.smaller};
`;

const Empty = styled.div`
  padding: 20px 12px;
  color: ${(props) => props.theme.secondaryText};
  text-align: center;
`;

const Footer = styled(ModalButtons)`
  align-items: center;
  gap: 8px;
  padding: 20px;

  .summary {
    color: ${(props) => props.theme.secondaryText};
    font-size: ${(props) => props.theme.fontSizes.smaller};
  }
`;

const SaveError = styled.div`
  margin: 12px 20px 0 20px;
  padding: 10px 14px;
  border-radius: 4px;
  background: ${(props) => transparentize(0.88, props.theme.error)};
  border: 1px solid ${(props) => transparentize(0.65, props.theme.error)};
  line-height: 1.45;
`;

interface NewCollection {
  key: number;
  title: string;
  private: boolean;
}

/** collection id -> whether the game should be in it once saved */
interface Checked {
  [id: number]: boolean;
}

let nextNewKey = 1;

function noop() {}

function getDiff(collections: Collection[], checked: Checked) {
  const adds: Collection[] = [];
  const removes: Collection[] = [];
  for (const c of collections) {
    const want = !!checked[c.id];
    const has = !!c.hasGame;
    if (want && !has) {
      adds.push(c);
    } else if (!want && has) {
      removes.push(c);
    }
  }
  return { adds, removes };
}

function exactMatchExists(
  title: string,
  collections: Collection[],
  newCollections: NewCollection[]
): boolean {
  const lower = title.toLowerCase();
  return (
    collections.some((c) => c.title.toLowerCase() === lower) ||
    newCollections.some((nc) => nc.title.toLowerCase() === lower)
  );
}

interface RowsProps {
  collections: Collection[];
  newCollections: NewCollection[];
  checked: Checked;
  filter: string;
  saving: boolean;
  onCreate: (ev: React.MouseEvent) => void;
  onRemoveNew: (key: number) => void;
  onSetNewPrivate: (key: number, value: boolean) => void;
  onSetChecked: (id: number, value: boolean) => void;
}

const Rows = ({
  collections,
  newCollections,
  checked,
  filter,
  saving,
  onCreate,
  onRemoveNew,
  onSetNewPrivate,
  onSetChecked,
}: RowsProps) => {
  const title = filter.trim();
  const needle = title.toLowerCase();
  const matches = (title: string) =>
    needle === "" || title.toLowerCase().includes(needle);

  const visibleNew = newCollections.filter((nc) => matches(nc.title));
  const visible = collections.filter((c) => matches(c.title));
  const canCreate =
    needle !== "" && !exactMatchExists(title, collections, newCollections);

  if (!canCreate && visibleNew.length === 0 && visible.length === 0) {
    return (
      <Empty>
        {collections.length === 0 && newCollections.length === 0
          ? T(["collection.dialog.empty"])
          : T(["collection.dialog.no_match"])}
      </Empty>
    );
  }

  return (
    <>
      {canCreate ? (
        <Row className={saving ? "disabled" : ""} onClick={onCreate}>
          <Checkbox checked={false} onChange={noop} disabled={saving} />
          <RowText>
            <span className="title">
              <Icon icon="plus" /> {T(["collection.dialog.create", { title }])}
            </span>
          </RowText>
        </Row>
      ) : null}
      {visibleNew.map((nc) => (
        <NewGroup key={`new-${nc.key}`}>
          <Row className={saving ? "disabled" : ""}>
            <Checkbox
              checked={true}
              onChange={() => onRemoveNew(nc.key)}
              disabled={saving}
            />
            <RowText>
              <span className="title">{nc.title}</span>
              <span className="meta">{T(["collection.dialog.new"])}</span>
            </RowText>
          </Row>
          <PrivateRow>
            <Checkbox
              checked={nc.private}
              onChange={(ev) => onSetNewPrivate(nc.key, ev.target.checked)}
              disabled={saving}
            />
            <span>{T(["collection.dialog.private"])}</span>
          </PrivateRow>
        </NewGroup>
      ))}
      {visible.map((c) => (
        <Row key={c.id} className={saving ? "disabled" : ""}>
          <Checkbox
            checked={!!checked[c.id]}
            onChange={(ev) => onSetChecked(c.id, ev.target.checked)}
            disabled={saving}
          />
          <RowText>
            <span className="title">{c.title}</span>
            <span className="meta">
              {T(["collection.item_count", { itemCount: c.gamesCount }])}
              {c.private ? <> · {T(["collection.info.private"])}</> : null}
            </span>
          </RowText>
        </Row>
      ))}
    </>
  );
};

interface SummaryProps {
  adds: number;
  removes: number;
  creates: number;
}

const Summary = ({ adds, removes, creates }: SummaryProps) => {
  const parts: React.ReactNode[] = [];
  if (adds > 0) {
    parts.push(T(["collection.dialog.summary_add", { count: adds }]));
  }
  if (removes > 0) {
    parts.push(T(["collection.dialog.summary_remove", { count: removes }]));
  }
  if (creates > 0) {
    parts.push(T(["collection.dialog.summary_create", { count: creates }]));
  }
  if (parts.length === 0) {
    return null;
  }
  return (
    <span className="summary">
      {parts.map((p, i) => (
        <React.Fragment key={i}>
          {i > 0 ? ", " : null}
          <span>{p}</span>
        </React.Fragment>
      ))}
    </span>
  );
};

type Props = ModalWidgetProps<GameCollectionsParams, GameCollectionsResponse>;

const GameCollections = ({ modal }: Props) => {
  const dispatch = useAppDispatch();
  const intl = useIntl();
  const profileId = useAppSelector((rs) => rs.profile.profile?.id);
  const { game } = modal.widgetParams;
  const filterRef = useRef<HTMLInputElement>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [checked, setChecked] = useState<Checked>({});
  const [filter, setFilter] = useState("");
  const [newCollections, setNewCollections] = useState<NewCollection[]>([]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // after a save that failed partway, keepChecked keeps what the user
  // picked, so only what didn't go through is still pending
  const load = (keepChecked = false) => {
    if (!profileId) {
      return;
    }
    setLoading(true);
    setError(null);
    doAsync(async () => {
      try {
        const res = await rcall(messages.FetchProfileCollections, {
          profileId,
          gameId: game.id,
        });
        const collections = res.items ?? [];
        setCollections(collections);
        setChecked((picked) => {
          const checked: Checked = {};
          for (const c of collections) {
            checked[c.id] =
              keepChecked && c.id in picked ? picked[c.id] : !!c.hasGame;
          }
          return checked;
        });
      } catch (e) {
        setError(e as Error);
      }
      setLoading(false);
    });
  };

  useEffect(() => load(), []);

  const { adds, removes } = getDiff(collections, checked);
  const hasChanges =
    adds.length > 0 || removes.length > 0 || newCollections.length > 0;
  const newTitle = filter.trim();

  const addNew = () => {
    const created = { key: nextNewKey++, title: newTitle, private: false };
    setNewCollections((newCollections) => [created, ...newCollections]);
    setFilter("");
    filterRef.current?.focus();
  };

  const removeNew = (key: number) => {
    setNewCollections((newCollections) =>
      newCollections.filter((nc) => nc.key !== key)
    );
  };

  const setNewPrivate = (key: number, value: boolean) => {
    setNewCollections((newCollections) =>
      newCollections.map((nc) =>
        nc.key === key ? { ...nc, private: value } : nc
      )
    );
  };

  const onFilterKeyDown = (ev: React.KeyboardEvent<HTMLInputElement>) => {
    if (ev.key !== "Enter") {
      return;
    }
    if (
      newTitle === "" ||
      exactMatchExists(newTitle, collections, newCollections) ||
      // the list to check the title against isn't there yet
      loading ||
      saving
    ) {
      return;
    }
    ev.preventDefault();
    addNew();
  };

  const onCreateClick = (ev: React.MouseEvent) => {
    ev.preventDefault();
    if (!saving) {
      addNew();
    }
  };

  const updateSaving = (saving: boolean, saveError: string | null = null) => {
    setSaving(saving);
    setSaveError(saveError);
    setModalUnclosable(dispatch, modal, saving);
  };

  const onSave = () => {
    if (!profileId) {
      return;
    }
    const creates = [...newCollections];

    updateSaving(true);
    doAsync(async () => {
      let changed = false;
      try {
        for (const nc of creates) {
          await rcall(messages.CollectionsCreate, {
            profileId,
            title: nc.title,
            private: nc.private,
            gameId: game.id,
          });
          changed = true;
          removeNew(nc.key);
        }
        for (const c of adds) {
          await rcall(messages.CollectionsAddGame, {
            profileId,
            collectionId: c.id,
            gameId: game.id,
          });
          changed = true;
        }
        for (const c of removes) {
          await rcall(messages.CollectionsRemoveGame, {
            profileId,
            collectionId: c.id,
            gameId: game.id,
          });
          changed = true;
        }
      } catch (e) {
        if (changed) {
          dispatch(actions.collectionsChanged({}));
        }
        updateSaving(false, getErrorMessage(e));
        // show what actually went through
        load(true);
        return;
      }

      if (changed) {
        dispatch(actions.collectionsChanged({}));
      }
      updateSaving(false);
      closeModal(dispatch, modal);
    });
  };

  return (
    <Container>
      <GameRow>
        <div className="cover">
          <GameCover game={game} />
        </div>
        <GameInfo>
          <span className="title">{game.title}</span>
          <span className="intro">{T(["collection.dialog.intro"])}</span>
        </GameInfo>
      </GameRow>

      <FilterRow>
        <Icon icon="search" />
        <Input
          type="text"
          ref={filterRef}
          value={filter}
          placeholder={TString(intl, ["collection.dialog.filter_placeholder"])}
          // not disabled while loading, which would refuse the autoFocus
          disabled={saving}
          onChange={(ev) => setFilter(ev.target.value)}
          onKeyDown={onFilterKeyDown}
          autoFocus
        />
      </FilterRow>

      {saveError ? (
        <SaveError>
          {T(["collection.dialog.save_failed", { message: saveError }])}
        </SaveError>
      ) : null}

      <List>
        {loading ? (
          <Empty>
            <LoadingCircle progress={-1} />
          </Empty>
        ) : error ? (
          <ErrorState error={error} />
        ) : (
          <Rows
            collections={collections}
            newCollections={newCollections}
            checked={checked}
            filter={filter}
            saving={saving}
            onCreate={onCreateClick}
            onRemoveNew={removeNew}
            onSetNewPrivate={setNewPrivate}
            onSetChecked={(id, value) =>
              setChecked((checked) => ({ ...checked, [id]: value }))
            }
          />
        )}
      </List>

      <Footer>
        <Summary
          adds={adds.length}
          removes={removes.length}
          creates={newCollections.length}
        />
        <Filler />
        <Button onClick={() => closeModal(dispatch, modal)} disabled={saving}>
          {T(["prompt.action.cancel"])}
        </Button>
        <Button
          primary
          onClick={onSave}
          // after a failed load the pending changes can't be trusted
          disabled={loading || saving || !!error || !hasChanges}
        >
          {saving ? <LoadingCircle progress={-1} /> : null}
          {T(["prompt.action.save"])}
        </Button>
      </Footer>
    </Container>
  );
};

export default GameCollections;
