import { OptionComponentProps } from "renderer/basics/SimpleSelect/DefaultOptionComponent";
import UploadIcon from "renderer/basics/UploadIcon";
import Icon from "renderer/basics/Icon";
import {
  formatUploadTitleFancy,
  formatUploadTitle,
} from "common/format/upload";
import { fileSize } from "common/format/filesize";
import { Upload } from "common/butlerd/messages";
import { LocalizedString } from "common/types";
import { T } from "renderer/t";
import PlatformIcon from "renderer/basics/PlatformIcons/PlatformIcon";
import classNames from "classnames";
import shared from "renderer/shared.module.css";
import styles from "./SelectValue.module.css";

export interface UploadOption {
  value: number | string;
  label: LocalizedString;
  upload?: Upload;
  /** not compatible with the current platform (shown behind a reveal) */
  incompatible?: boolean;
  isHeader?: boolean;
  /** reveal-more affordance rather than a real upload */
  isAction?: boolean;
  onSelect?: () => void;
}

export default function UploadOptionComponent(
  props: OptionComponentProps<UploadOption>
) {
  const { option } = props;
  if (option.isAction) {
    return (
      <div className={classNames(styles.selectValue, styles.action)}>
        <Icon icon="plus" className={styles.actionGlyph} />
        <div className={classNames(shared.singleLine, styles.title)}>
          {T(option.label)}
        </div>
      </div>
    );
  }
  const u = option.upload;
  if (!u) {
    // group headers are rendered by SimpleSelect itself, never by us
    return null;
  }
  return (
    <div
      className={classNames(
        styles.selectValue,
        props.option.incompatible && styles.incompatible
      )}
    >
      {props.option.incompatible ? (
        <Icon icon="warning" className={styles.warningGlyph} />
      ) : null}
      <UploadIcon upload={u} />
      <div
        className={classNames(shared.singleLine, styles.title)}
        title={formatUploadTitle(u)}
      >
        {formatUploadTitleFancy(u)}
      </div>
      <PlatformIcon target={u} field="windows" />
      <PlatformIcon target={u} field="linux" />
      <PlatformIcon target={u} field="osx" />
      {u.size > 0 ? <div className={styles.tag}>{fileSize(u.size)}</div> : null}
      {u.demo ? (
        <div className={styles.tag}>{T(["pick_update_upload.tags.demo"])}</div>
      ) : null}
    </div>
  );
}
