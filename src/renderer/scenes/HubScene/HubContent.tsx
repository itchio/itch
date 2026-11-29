import React from "react";
import Meats from "renderer/scenes/HubScene/Meats";
import styled from "renderer/styles";

const ContentContainer = styled.div`
  overflow: hidden;
  display: flex;
  flex-direction: column;
  flex-grow: 1;
`;

const HubContent = () => (
  <ContentContainer>
    <Meats />
  </ContentContainer>
);

export default HubContent;
