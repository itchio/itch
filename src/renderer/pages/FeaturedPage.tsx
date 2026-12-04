import urls from "common/constants/urls";
import { useEffect } from "react";
import { dispatchTabEvolve } from "renderer/helpers/tab-utils";
import { useAppDispatch } from "renderer/hooks/redux";
import { useTab } from "renderer/hooks/useTab";
import { MeatProps } from "renderer/scenes/HubScene/Meats/types";

// itch://featured is only an alias, it sends the tab to the site
const FeaturedPage = (_props: MeatProps) => {
  const tab = useTab();
  const dispatch = useAppDispatch();

  useEffect(() => {
    // normalize itchio url with trailing slash so tab history works correctly
    const url = new URL(urls.itchio).href;
    dispatchTabEvolve({ tab, dispatch }, { replace: true, url });
  }, []);

  return null;
};

export default FeaturedPage;
