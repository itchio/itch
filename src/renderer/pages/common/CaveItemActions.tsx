import React from "react";
import { Cave } from "common/butlerd/messages";
import { actions } from "common/actions";
import IconButton from "renderer/basics/IconButton";
import { useAppDispatch } from "renderer/hooks/redux";
import StandardMainAction from "renderer/pages/common/StandardMainAction";
import { _ } from "renderer/t";
import classNames from "classnames";
import styles from "renderer/pages/common/CaveItemActions.module.css";

interface Props {
  cave: Cave;
}

const CaveItemActions = ({ cave }: Props) => {
  const dispatch = useAppDispatch();

  return (
    <>
      <IconButton
        className={classNames(styles.manageButton, "manage-cave")}
        big
        emphasized
        icon="cog"
        hint={_("grid.item.manage")}
        onClick={() => dispatch(actions.manageCave({ caveId: cave.id }))}
      />
      <StandardMainAction game={cave.game} caveId={cave.id} />
    </>
  );
};

export default CaveItemActions;
