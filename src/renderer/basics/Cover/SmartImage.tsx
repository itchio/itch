import React, { useLayoutEffect } from "react";
import styled from "renderer/styles";

interface Props {
  src?: string;
  alt?: string;
  className?: string;
  onLoadStart: () => void;
  onLoadEnd: () => void;
  onError: () => void;
}

const Image = ({ onLoadStart, onLoadEnd, ...restProps }: Props) => {
  // a new src is a new load. Layout effect so it always runs before the
  // image can report that it loaded
  useLayoutEffect(() => {
    onLoadStart();
  }, [restProps.src]);

  return <img {...restProps} onLoad={onLoadEnd} />;
};

export default styled(Image)`
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;

  object-fit: cover;

  &.error {
    visibility: hidden;
  }
`;
