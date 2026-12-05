import React from "react";
import classNames from "classnames";
import PlatformIcon from "renderer/basics/PlatformIcons/PlatformIcon";
import Icon from "renderer/basics/Icon";
import { PlatformHolder, hasPlatforms } from "common/constants/platform-data";
import styles from "renderer/basics/PlatformIcons/PlatformIcons.module.css";

interface Props {
  target: PlatformHolder;
  className?: string;
  before?: () => JSX.Element;
}

const PlatformIcons = ({ target, before, className }: Props) => {
  if (!hasPlatforms(target)) {
    return null;
  }

  return (
    <>
      {before ? before() : null}
      <span className={classNames(styles.platformIcons, className)}>
        <PlatformIcon field="windows" target={target} />
        <PlatformIcon field="osx" target={target} />
        <PlatformIcon field="linux" target={target} />
        {target.type === "html" ? <Icon icon="html5" hint="web" /> : null}
      </span>
    </>
  );
};

export default PlatformIcons;
