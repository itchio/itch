import { actions } from "common/actions";
import { getErrorMessage } from "common/butlerd/errors";
import * as messages from "common/butlerd/messages";
import { Collection } from "common/butlerd/messages";
import { ModalWidgetProps } from "common/modals";
import {
  GameCollectionsParams,
  GameCollectionsResponse,
} from "common/modals/types";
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
import { T, TString } from "renderer/t";
import { useIntl } from "react-intl";
import classNames from "classnames";
import shared from "renderer/shared.module.css";
import styles from "./GameCollections.module.css";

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
      <div className={styles.empty}>
        {collections.length === 0 && newCollections.length === 0
          ? T(["collection.dialog.empty"])
          : T(["collection.dialog.no_match"])}
      </div>
    );
  }

  return (
    <>
      {canCreate ? (
        <label
          className={classNames(styles.row, saving && styles.disabled)}
          onClick={onCreate}
        >
          <Checkbox checked={false} onChange={noop} disabled={saving} />
          <span className={styles.text}>
            <span className={shared.singleLine}>
              <Icon icon="plus" /> {T(["collection.dialog.create", { title }])}
            </span>
          </span>
        </label>
      ) : null}
      {visibleNew.map((nc) => (
        <div className={styles.newGroup} key={`new-${nc.key}`}>
          <label className={classNames(styles.row, saving && styles.disabled)}>
            <Checkbox
              checked={true}
              onChange={() => onRemoveNew(nc.key)}
              disabled={saving}
            />
            <span className={styles.text}>
              <span className={shared.singleLine}>{nc.title}</span>
              <span className={styles.meta}>
                {T(["collection.dialog.new"])}
              </span>
            </span>
          </label>
          <label className={styles.privateRow}>
            <Checkbox
              checked={nc.private}
              onChange={(ev) => onSetNewPrivate(nc.key, ev.target.checked)}
              disabled={saving}
            />
            <span>{T(["collection.dialog.private"])}</span>
          </label>
        </div>
      ))}
      {visible.map((c) => (
        <label
          key={c.id}
          className={classNames(styles.row, saving && styles.disabled)}
        >
          <Checkbox
            checked={!!checked[c.id]}
            onChange={(ev) => onSetChecked(c.id, ev.target.checked)}
            disabled={saving}
          />
          <span className={styles.text}>
            <span className={shared.singleLine}>{c.title}</span>
            <span className={styles.meta}>
              {T(["collection.item_count", { itemCount: c.gamesCount }])}
              {c.private ? <> · {T(["collection.info.private"])}</> : null}
            </span>
          </span>
        </label>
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
    <span className={styles.summary}>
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
    <ModalWidgetDiv className={styles.container}>
      <div className={styles.game}>
        <div className={styles.cover}>
          <GameCover game={game} />
        </div>
        <div className={styles.gameInfo}>
          <span className={classNames(shared.singleLine, styles.gameTitle)}>
            {game.title}
          </span>
          <span className={styles.intro}>{T(["collection.dialog.intro"])}</span>
        </div>
      </div>

      <div className={styles.filter}>
        <Icon className={styles.filterIcon} icon="search" />
        <Input
          className={styles.filterInput}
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
      </div>

      {saveError ? (
        <div className={styles.saveError}>
          {T(["collection.dialog.save_failed", { message: saveError }])}
        </div>
      ) : null}

      <div className={styles.list}>
        {loading ? (
          <div className={styles.empty}>
            <LoadingCircle progress={-1} />
          </div>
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
      </div>

      <ModalButtons className={styles.footer}>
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
      </ModalButtons>
    </ModalWidgetDiv>
  );
};

export default GameCollections;
