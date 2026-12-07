import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { avenourApi, extractApiError } from "../services/api";

const AvenourContext = createContext(null);

export const DEFAULT_USER_ID = "default-user";

export function AvenourProvider({ children }) {
  const [userId] = useState(DEFAULT_USER_ID);
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const loadProfile = useCallback(async () => {
    setProfileLoading(true);
    setProfileError(null);
    try {
      const data = await avenourApi.getProfile(userId);
      setProfile(data);
    } catch (err) {
      setProfileError(extractApiError(err, "Failed to load user profile."));
    } finally {
      setProfileLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const triggerGlobalRefresh = useCallback(() => {
    setRefreshTick((t) => t + 1);
    loadProfile();
  }, [loadProfile]);

  const value = {
    userId,
    profile,
    setProfile,
    profileLoading,
    profileError,
    refreshProfile: loadProfile,
    refreshTick,
    triggerGlobalRefresh,
  };

  return (
    <AvenourContext.Provider value={value}>{children}</AvenourContext.Provider>
  );
}

export function useAvenour() {
  const ctx = useContext(AvenourContext);
  if (!ctx) {
    throw new Error("useAvenour must be used within AvenourProvider");
  }
  return ctx;
}
