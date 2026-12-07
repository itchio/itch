import { InstallLocationSummary } from "common/butlerd/messages";
import { fileSize } from "common/format/filesize";
import { LocalizedString } from "common/types";
import Icon from "renderer/basics/Icon";
import { OptionComponentProps } from "renderer/basics/SimpleSelect/DefaultOptionComponent";
import { T } from "renderer/t";
import classNames from "classnames";
import shared from "renderer/shared.module.css";
import styles from "./SelectValue.module.css";

export const InstallLocationOptionAdd = "_add";

export interface InstallLocationOption {
  value: string;
  label: LocalizedString;
  /** null for the "add install location" pseudo-option */
  location: InstallLocationSummary | null;
}

export default function InstallLocationOptionComponent(
  props: OptionComponentProps<InstallLocationOption>
) {
  const l = props.option.location;
  if (!l) {
    return (
      <div className={styles.selectValue}>
        <Icon icon="plus" />
        <div className={classNames(shared.singleLine, styles.title)}>
          {T(props.option.label)}
        </div>
      </div>
    );
  }

  return (
    <div className={styles.selectValue}>
      <Icon icon="folder-open" />
      <div
        className={classNames(shared.singleLine, styles.title)}
        title={l.path}
      >
        {l.path}
      </div>
      {l.sizeInfo ? (
        <div className={styles.tag}>{fileSize(l.sizeInfo.freeSize)}</div>
      ) : null}
    </div>
  );
}
