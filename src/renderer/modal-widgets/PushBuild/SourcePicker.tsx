import React, { useState } from "react";
import { useIntl } from "react-intl";
import Button from "renderer/basics/Button";
import Icon from "renderer/basics/Icon";
import Link from "renderer/basics/Link";
import { electron } from "renderer/bridge";
import { T, TString, _ } from "renderer/t";
import classNames from "classnames";
import styles from "./SourcePicker.module.css";

interface Props {
  src: string | null;
  onChange: (src: string | null) => void;
}

const SourcePicker = ({ src, onChange }: Props) => {
  const intl = useIntl();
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
      title: TString(intl, _("upload.pick_folder_title")),
      properties: ["openDirectory"],
    });

  const onBrowseZip = () =>
    browse({
      title: TString(intl, _("upload.pick_zip_title")),
      properties: ["openFile"],
      filters: [
        {
          name: TString(intl, _("upload.zip_filter_name")),
          extensions: ["zip"],
        },
      ],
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
    <div
      className={classNames(styles.picker, hover && styles.dragover)}
      onDragOver={(ev) => {
        ev.preventDefault();
        setHover(true);
      }}
      onDragLeave={(ev) => {
        // moving onto a child fires this too. Goes by position, a drag
        // from outside the window may not report a relatedTarget
        const rect = ev.currentTarget.getBoundingClientRect();
        const inside =
          ev.clientX > rect.left &&
          ev.clientX < rect.right &&
          ev.clientY > rect.top &&
          ev.clientY < rect.bottom;
        if (!inside) {
          setHover(false);
        }
      }}
      onDrop={onDrop}
    >
      <div className={styles.hint}>
        <Icon icon="upload" /> {T(_("upload.pick_source_hint"))}
      </div>
      <div className={styles.actions}>
        <Button primary icon="folder-open" onClick={onBrowseFolder}>
          {T(_("upload.select_folder"))}
        </Button>
        <Link onClick={onBrowseZip}>{T(_("upload.select_zip"))}</Link>
      </div>
      {src ? <div className={styles.path}>{src}</div> : null}
    </div>
  );
};

export default SourcePicker;
