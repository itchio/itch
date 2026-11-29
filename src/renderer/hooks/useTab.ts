import React, { useContext } from "react";

const tabContext = React.createContext<string | undefined>(undefined);

/** Wraps everything rendered inside a tab (see HubScene/Meats). */
export const TabProvider = tabContext.Provider;

/** Id of the tab this component is rendered in. */
export function useTab(): string {
  const tab = useContext(tabContext);
  if (tab === undefined) {
    throw new Error("useTab called outside of a TabProvider");
  }
  return tab;
}
