import { actions } from "common/actions";
import { Upload } from "common/butlerd/messages";
import { fileSize } from "common/format/filesize";
import { formatUploadTitle } from "common/format/upload";
import { ManageGameParams, ManageGameResponse } from "common/modals/types";
import { ambientWind } from "common/util/navigation";
import React from "react";
import Button from "renderer/basics/Button";
import Filler from "renderer/basics/Filler";
import LastPlayed from "renderer/basics/LastPlayed";
import TotalPlaytime from "renderer/basics/TotalPlaytime";
import UploadIcon from "renderer/basics/UploadIcon";
import { useAppDispatch } from "renderer/hooks/redux";
import { ModalWidgetDiv } from "renderer/modal-widgets/styles";
import styled from "renderer/styles";
import { T } from "renderer/t";
import { ModalWidgetProps } from "common/modals";
import { getCaveSummary } from "common/butlerd/utils";

const CaveItemList = styled.div`
  margin: 8px 0;
`;

const CaveItem = styled.div`
  margin: 12px 4px;
  padding: 4px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: ${(props) => props.theme.itemBackground};
  border-radius: 2px;

  display: flex;
  flex-direction: row;
  align-items: center;
`;

const CaveDetails = styled.div`
  display: flex;
  flex-direction: column;
`;

const CaveDetailsRow = styled.div`
  padding: 6px 0;

  display: flex;
  flex-direction: row;
  align-items: center;

  .platform-icons {
    margin-left: 8px;
  }

  &.smaller {
    font-size: 90%;
  }
`;

const Spacer = styled.div`
  height: 1px;
  width: 8px;
`;

const CaveItemActions = styled.div`
  display: flex;
  flex-direction: row;
  margin-right: 8px;
`;

const Title = styled.div`
  margin-left: 8px;
  font-weight: bold;

  display: flex;
  flex-direction: row;
  align-items: center;
`;

const FileSize = styled.div`
  color: ${(props) => props.theme.secondaryText};
  margin-left: 8px;
`;

const ManageGameDiv = styled(ModalWidgetDiv)`
  min-width: 600px;
  min-height: 300px;
`;

const UploadTitle = ({ upload }: { upload: Upload }) => (
  <>
    <UploadIcon upload={upload} />
    <Spacer />
    {formatUploadTitle(upload)}
  </>
);

type Props = ModalWidgetProps<ManageGameParams, ManageGameResponse>;

const ManageGame = ({ modal }: Props) => {
  const dispatch = useAppDispatch();
  const { game, caves } = modal.widgetParams;

  if (!caves || caves.length === 0) {
    return (
      <ManageGameDiv>
        <p>{T(["prompt.manage_game.not_installed"])}</p>
      </ManageGameDiv>
    );
  }

  const onManage = (caveId: string) => {
    dispatch(
      actions.closeModal({
        wind: ambientWind(),
        id: modal.id,
        action: actions.manageCave({ caveId, fromManageGame: true }),
      })
    );
  };

  return (
    <ManageGameDiv>
      <p>{T(["prompt.manage_game.installed_uploads"])}</p>

      <CaveItemList>
        {caves.map((cave) => {
          const caveSummary = getCaveSummary(cave);

          return (
            <CaveItem key={cave.id}>
              <CaveDetails>
                <CaveDetailsRow>
                  <Title>
                    <UploadTitle upload={cave.upload} />
                  </Title>
                </CaveDetailsRow>
                <CaveDetailsRow className="smaller">
                  {cave.installInfo.installedSize ? (
                    <FileSize>
                      {fileSize(cave.installInfo.installedSize)}
                    </FileSize>
                  ) : null}
                  <Spacer />
                  <LastPlayed game={game} cave={caveSummary} />
                  <Spacer />
                  <TotalPlaytime game={game} cave={caveSummary} />
                </CaveDetailsRow>
              </CaveDetails>
              <Filler />
              <CaveItemActions>
                <Button
                  className="manage-cave"
                  data-cave-id={cave.id}
                  icon="cog"
                  primary
                  onClick={() => onManage(cave.id)}
                >
                  {T(["grid.item.manage"])}
                </Button>
              </CaveItemActions>
            </CaveItem>
          );
        })}
      </CaveItemList>
    </ManageGameDiv>
  );
};

export default ManageGame;
