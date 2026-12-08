import classNames from "classnames";
import { actions } from "common/actions";
import { Game } from "common/butlerd/messages";
import {
  Access,
  GameStatus,
  OperationType,
} from "common/helpers/get-game-status";
import { LocalizedString } from "common/types";
import { actionForGame } from "common/util/action-for-game";
import { taskIcon } from "common/format/operation";
import React from "react";
import Button from "renderer/basics/Button";
import Icon from "renderer/basics/Icon";
import IconButton from "renderer/basics/IconButton";
import LoadingCircle from "renderer/basics/LoadingCircle";
import { T } from "renderer/t";
import { useAppDispatch } from "renderer/hooks/redux";
import { isSecretClick } from "common/helpers/secret-click";

interface Props {
  game: Game;
  caveId?: string;
  status: GameStatus;

  wide?: boolean;
  className?: string;
  iconOnly?: boolean;
}

const MainAction = ({
  game,
  caveId,
  status,
  wide,
  className,
  iconOnly,
}: Props) => {
  const dispatch = useAppDispatch();
  const { cave, access, operation, update } = status;

  const onClick = (e: React.MouseEvent<any>) => {
    e.stopPropagation();

    if (isSecretClick(e)) {
      if (cave) {
        dispatch(actions.viewCaveDetails({ caveId: cave.id }));
      }
      return;
    }

    if (operation) {
      if (operation.type === OperationType.Download) {
        dispatch(actions.navigate({ wind: "root", url: "itch://downloads" }));
      } else if (operation.type === OperationType.Task) {
        if (operation.name === "launch") {
          dispatch(
            actions.forceCloseGameRequest({
              game,
              // the status is only for this install when it still exists
              caveId: caveId && cave ? caveId : undefined,
            })
          );
        }
      }
    } else if (cave) {
      if (update) {
        dispatch(actions.showGameUpdate({ update }));
      } else {
        dispatch(actions.queueGame({ game, caveId }));
      }
    } else {
      if (access === Access.None) {
        dispatch(actions.initiatePurchase({ game }));
      } else {
        dispatch(actions.queueGame({ game }));
      }
    }
  };

  let translucent = false;
  let iconComponent: JSX.Element | undefined;
  let icon: string | undefined;
  let label: LocalizedString | undefined;
  // every state is a call to action except an operation in flight, which
  // is a status readout. A running game is in between: a stop button,
  // kept secondary
  let primary = true;

  if (operation) {
    const { type, progress } = operation;
    const running =
      operation.type === OperationType.Task &&
      operation.name === "launch" &&
      operation.stage === "run";
    primary = false;
    translucent = true;
    if (operation.paused) {
      iconComponent = <Icon icon="stopwatch" />;
    } else if (!operation.active) {
      iconComponent = <Icon icon="stopwatch" />;
    } else if (running) {
      // the game is up: nothing is in progress and nothing should animate
      // next to it. The button stops it, like the sidebar's
      translucent = false;
      iconComponent = <Icon icon={taskIcon("launch")} />;
    } else {
      iconComponent = (
        <LoadingCircle
          wide={wide}
          progress={progress !== null && progress > 0 ? progress : 0.1}
        />
      );
    }

    if (type === OperationType.Download) {
      if (operation.paused) {
        label = ["grid.item.downloads_paused"];
      } else if (operation.active) {
        label = ["grid.item.installing"];
      } else {
        label = ["grid.item.queued"];
      }
    } else if (type === OperationType.Task) {
      const { name, stage } = operation;
      if (name === "launch") {
        if (running) {
          label = ["grid.item.stop"];
        } else if (stage === "prepare") {
          label = ["grid.item.running.prepare"];
        } else if (stage === "clean") {
          label = ["grid.item.running.clean"];
        } else {
          label = ["grid.item.running"];
        }
      } else if (name === "uninstall") {
        label = ["grid.item.uninstalling"];
      } else if (name === "install-queue") {
        label = ["grid.item.queueing"];
      } else {
        label = ["grid.item.installing"];
      }
    }
  } else if (cave) {
    if (update) {
      label = ["grid.item.update"];
      icon = "star";
    } else {
      const action = actionForGame(game, cave);
      label = [`grid.item.${action}`];

      if (action === "open") {
        icon = "folder-open";
      } else {
        icon = "play2";
      }
    }
  } else {
    if (access === Access.Demo || access === Access.Press) {
      label = ["grid.item.review"];
      icon = "install";
    } else if (
      access === Access.Pwyw ||
      access === Access.Free ||
      access === Access.Key ||
      access === Access.Edit
    ) {
      label = ["grid.item.install"];
      icon = "install";
    } else {
      label = ["grid.item.buy_now"];
      icon = "shopping_cart";
    }
  }

  if (!label) {
    return null;
  }

  if (iconOnly) {
    if (!iconComponent) {
      if (icon) {
        iconComponent = <Icon icon={icon} />;
      }
    }
    return (
      <IconButton
        onClick={onClick}
        className={classNames(className, "main-action")}
        data-game-id={game.id}
        icon={iconComponent}
        hint={label}
        hintPosition="left"
      />
    );
  }

  return (
    <Button
      onClick={onClick}
      className={classNames(className, "main-action")}
      wide={wide}
      translucent={translucent}
      iconComponent={iconComponent}
      label={T(label)}
      primary={primary}
      data-game-id={game.id}
    />
  );
};

export default React.memo(MainAction);
