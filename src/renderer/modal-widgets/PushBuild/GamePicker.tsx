import React from "react";
import { Game, Profile } from "common/butlerd/messages";
import * as messages from "common/butlerd/messages";
import ErrorState from "renderer/basics/ErrorState";
import LoadingState from "renderer/basics/LoadingState";
import { useButlerd } from "renderer/hooks/useButlerd";
import { T, _ } from "renderer/t";
import styles from "./GamePicker.module.css";

interface Props {
  profile: Profile;
  selectedGameId: number | null;
  onChange: (game: Game | null) => void;
}

const GamePicker = ({ profile, selectedGameId, onChange }: Props) => {
  const { loading, error, result } = useButlerd(messages.FetchProfileGames, {
    profileId: profile.id,
  });

  if (loading && !result) {
    return <LoadingState />;
  }
  if (error) {
    return <ErrorState error={error} />;
  }

  const games = result?.items?.map((pg) => pg.game) ?? [];

  const handleChange = (ev: React.ChangeEvent<HTMLSelectElement>) => {
    const id = parseInt(ev.target.value, 10);
    onChange(games.find((g) => g.id === id) ?? null);
  };

  return (
    <div className={styles.picker}>
      <label className={styles.label} htmlFor="upload-game-picker">
        {T(_("upload.pick_game"))}
      </label>
      <select
        className={styles.select}
        id="upload-game-picker"
        value={selectedGameId ?? ""}
        onChange={handleChange}
      >
        <option value="">
          {games.length === 0
            ? "(no games on this account)"
            : "— select a game —"}
        </option>
        {games.map((g) => (
          <option key={g.id} value={g.id}>
            {g.title}
          </option>
        ))}
      </select>
    </div>
  );
};

export default GamePicker;
