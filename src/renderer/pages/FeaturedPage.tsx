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
    dispatchTabEvolve({ tab, dispatch }, { replace: true, url: urls.itchio });
  }, []);

  return null;
};

export default FeaturedPage;
