import React from "react";
import { Cave } from "common/butlerd/messages";
import { actions } from "common/actions";
import IconButton from "renderer/basics/IconButton";
import { useAppDispatch } from "renderer/hooks/redux";
import StandardMainAction from "renderer/pages/common/StandardMainAction";
import styled from "renderer/styles";
import { _ } from "renderer/t";

const Spacer = styled.div`
  width: 12px;
  flex-shrink: 0;
`;

interface Props {
  cave: Cave;
}

const CaveItemActions = ({ cave }: Props) => {
  const dispatch = useAppDispatch();

  return (
    <>
      <IconButton
        className="manage-cave"
        big
        emphasized
        icon="cog"
        hint={_("grid.item.manage")}
        onClick={() => dispatch(actions.manageCave({ caveId: cave.id }))}
      />
      <Spacer />
      <StandardMainAction game={cave.game} caveId={cave.id} />
    </>
  );
};

export default CaveItemActions;
