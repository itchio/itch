import "../fonts/icomoon/style.css";
import "../fonts/lato/latofonts-custom.css";
import "react-hint/css/index.css";
import "react-tabs/style/react-tabs.css";
// after the libraries it restyles, before the modules that build on it
import "renderer/global-styles/index.css";
// first, so a component's own module can override the shared classes
import "renderer/shared.module.css";
import React from "react";
import Layout from "renderer/App/Layout";
import Modals from "renderer/App/Modals";
import { doesEventMeanBackground } from "renderer/helpers/whenClickNavigates";
import { actions } from "common/actions";
import { useAppDispatch } from "renderer/hooks/redux";
import ThemeVars from "renderer/global-styles";

// the <a> the click landed in, if any
function findLink(target: HTMLElement | null): HTMLLinkElement | null {
  while (target) {
    if (target.tagName == "A") {
      return target as HTMLLinkElement;
    }
    target = target.parentElement;
  }
  return null;
}

const AppContents = () => {
  const dispatch = useAppDispatch();

  // links never navigate the window itself, they go through the store
  const onClickCapture = (e: React.MouseEvent<HTMLElement>) => {
    const link = findLink(e.target as HTMLElement);
    if (!link) {
      return;
    }

    const href = link.href;
    e.preventDefault();
    e.stopPropagation();
    if (link.target === "_popout") {
      dispatch(
        actions.openInExternalBrowser({
          url: href,
        })
      );
    } else {
      dispatch(
        actions.navigate({
          wind: "root",
          url: href,
          background: doesEventMeanBackground(e),
          replace: link.target === "_replace",
        })
      );
    }
  };

  return (
    <div onClickCapture={onClickCapture}>
      <ThemeVars />
      <Layout />
      <Modals />
    </div>
  );
};

export default AppContents;
