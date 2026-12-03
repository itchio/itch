import React, { useState } from "react";
import Button from "renderer/basics/Button";
import Icon from "renderer/basics/Icon";
import Link from "renderer/basics/Link";
import { electron } from "renderer/bridge";
import styled from "renderer/styles";
import { T, _ } from "renderer/t";

const Wrapper = styled.div`
  margin: 16px 0;
  padding: 24px;
  border: 2px dashed ${(props) => props.theme.inputBorder};
  border-radius: 4px;
  background: ${(props) => props.theme.itemBackground};
  text-align: center;
  transition: border-color 0.15s, background 0.15s;

  &.dragover {
    border-color: ${(props) => props.theme.accent};
    background: rgba(255, 255, 255, 0.04);
  }
`;

const PathLine = styled.div`
  margin: 12px 0;
  font-family: monospace;
  font-size: 90%;
  color: ${(props) => props.theme.secondaryText};
  word-break: break-all;
`;

const Hint = styled.div`
  color: ${(props) => props.theme.secondaryText};
  margin-bottom: 12px;
`;

const Actions = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
`;

interface Props {
  src: string | null;
  onChange: (src: string | null) => void;
}

const SourcePicker = ({ src, onChange }: Props) => {
  // a file is being dragged over the drop area
  const [hover, setHover] = useState(false);

  const browse = async (
    options: Parameters<typeof electron.showOpenDialog>[0]
  ) => {
    const filePaths = await electron.showOpenDialog(options);
    if (filePaths && filePaths.length > 0) {
      onChange(filePaths[0]);
    }
  };

  const onBrowseFolder = () =>
    browse({
      title: "Pick a folder to push",
      properties: ["openDirectory"],
    });

  const onBrowseZip = () =>
    browse({
      title: "Pick a .zip to push",
      properties: ["openFile"],
      filters: [{ name: "Archives", extensions: ["zip"] }],
    });

  const onDrop = (ev: React.DragEvent) => {
    ev.preventDefault();
    setHover(false);
    const file = ev.dataTransfer.files?.[0];
    if (!file) return;
    const path = electron.getPathForFile(file);
    if (path) {
      onChange(path);
    }
  };

  return (
    <Wrapper
      className={hover ? "dragover" : ""}
      onDragOver={(ev) => {
        ev.preventDefault();
        setHover(true);
      }}
      onDragLeave={() => setHover(false)}
      onDrop={onDrop}
    >
      <Hint>
        <Icon icon="upload" /> {T(_("upload.pick_source_hint"))}
      </Hint>
      <Actions>
        <Button primary icon="folder-open" onClick={onBrowseFolder}>
          {T(_("upload.select_folder"))}
        </Button>
        <Link onClick={onBrowseZip}>{T(_("upload.select_zip"))}</Link>
      </Actions>
      {src ? <PathLine>{src}</PathLine> : null}
    </Wrapper>
  );
};

export default SourcePicker;
