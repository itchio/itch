import { Profile } from "common/butlerd/messages";
import { createContext, useContext } from "react";

const profileContext = createContext<Profile | null>(null);

/** Wraps everything that's only shown post-login (see App/Layout). */
export const ProfileProvider = profileContext.Provider;

/** The logged-in profile. Only available under a ProfileProvider. */
export function useProfile(): Profile {
  const profile = useContext(profileContext);
  if (!profile) {
    throw new Error("useProfile called without a logged-in profile");
  }
  return profile;
}
