import React from "react";
import Icon from "renderer/basics/Icon";
import platformData, { PlatformHolder } from "common/constants/platform-data";

interface Props {
  target: PlatformHolder;
  field: keyof typeof platformData;
  before?: React.ReactNode;
}

const PlatformIcon = ({ target, field, before }: Props) => {
  if (!target.platforms || !(target.platforms as any)[field]) {
    return null;
  }

  const data = platformData[field];
  return (
    <>
      {before}
      <Icon hint={data.platform} icon={data.icon} />
    </>
  );
};

export default PlatformIcon;
