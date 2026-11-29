import { actions } from "common/actions";
import React from "react";
import Link from "renderer/basics/Link";
import { useAppDispatch } from "renderer/hooks/redux";
import styled from "renderer/styles";
import { T } from "renderer/t";

const DisabledBrowserContainer = styled.div`
  display: flex;
  width: 100%;
  height: 100%;
  align-items: center;
  overflow: hidden;

  background: ${(props) => props.theme.meatBackground};
`;

const DisabledBrowserDiv = styled.div`
  width: 100%;
  text-align: center;

  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: center;
`;

const Spacer = styled.div`
  height: 1px;
  width: 10px;
`;

const DisabledBrowser = () => {
  const dispatch = useAppDispatch();

  return (
    <DisabledBrowserContainer>
      <DisabledBrowserDiv>
        {T(["browser.disabled"])}
        <Spacer />
        <Link
          label={T(["browser.reenable"])}
          onClick={() =>
            dispatch(actions.updatePreferences({ disableBrowser: false }))
          }
        />
      </DisabledBrowserDiv>
    </DisabledBrowserContainer>
  );
};

export default DisabledBrowser;
