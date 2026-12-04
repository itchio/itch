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
    // with the slash, as the page reports it once loaded. Without it the
    // loaded url counts as a second history entry and back loops
    dispatchTabEvolve(
      { tab, dispatch },
      { replace: true, url: new URL(urls.itchio).href }
    );
  }, []);

  return null;
};

export default FeaturedPage;
