import classNames from "classnames";
import React from "react";
import LoadingCircle from "renderer/basics/LoadingCircle";
import { useAppSelector } from "renderer/hooks/redux";
import styled from "renderer/styles";
import { T, _ } from "renderer/t";

const ScanningIndicatorDiv = styled.div`
  font-size: ${(props) => props.theme.fontSizes.smaller};
  height: 15px;
  opacity: 0;
  transition: all 0.4s;

  display: flex;
  flex-flow: row;
  align-items: center;
  padding: 0 12px;

  .spacer {
    width: 8px;
  }

  &.active {
    opacity: 1;
  }
`;

const ScanningIndicator = () => {
  const progress = useAppSelector((rs) => rs.system.locationScanProgress);
  const active = progress != null;

  return (
    <ScanningIndicatorDiv className={classNames({ active })}>
      {active ? (
        <>
          <LoadingCircle progress={progress} />
          <div className="spacer" />
          {T(_("preferences.scan_install_locations.title"))}
        </>
      ) : null}
    </ScanningIndicatorDiv>
  );
};

export default ScanningIndicator;
