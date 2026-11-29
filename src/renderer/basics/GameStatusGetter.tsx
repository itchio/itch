import { Game } from "common/butlerd/messages";
import getGameStatus, { GameStatus } from "common/helpers/get-game-status";
import { useAppSelector } from "renderer/hooks/redux";

interface Props {
  game: Game;
  caveId?: string;
  render: (status: GameStatus) => JSX.Element;
}

const GameStatusGetter = ({ game, caveId, render }: Props) => {
  const status = useAppSelector((rs) => getGameStatus(rs, game, caveId));
  return render(status);
};

export default GameStatusGetter;
