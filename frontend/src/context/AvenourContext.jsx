import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  avenourApi,
  extractApiError,
  setUnauthorizedHandler,
} from "../services/api";

const AvenourContext = createContext(null);

export function AvenourProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const clearSessionState = useCallback(() => {
    setUser(null);
    setProfile(null);
    setProfileError(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(clearSessionState);
    return () => setUnauthorizedHandler(null);
  }, [clearSessionState]);

  const loadProfile = useCallback(async () => {
    setProfileLoading(true);
    setProfileError(null);
    try {
      const data = await avenourApi.getProfile();
      setProfile(data);
    } catch (err) {
      setProfileError(extractApiError(err, "Failed to load user profile."));
    } finally {
      setProfileLoading(false);
    }
  }, []);

  const checkAuthSession = useCallback(async () => {
    setAuthLoading(true);
    try {
      const me = await avenourApi.getMe();
      setUser(me);
      await loadProfile();
    } catch {
      clearSessionState();
    } finally {
      setAuthLoading(false);
    }
  }, [clearSessionState, loadProfile]);

  useEffect(() => {
    checkAuthSession();
  }, [checkAuthSession]);

  const signIn = useCallback(
    async (credentials) => {
      const session = await avenourApi.login(credentials);
      setUser(session.user);
      await loadProfile();
      return session;
    },
    [loadProfile]
  );

  const signUp = useCallback(
    async (payload) => {
      const session = await avenourApi.register(payload);
      setUser(session.user);
      await loadProfile();
      return session;
    },
    [loadProfile]
  );

  const signOut = useCallback(async () => {
    try {
      await avenourApi.logout();
    } finally {
      clearSessionState();
    }
  }, [clearSessionState]);

  const triggerGlobalRefresh = useCallback(() => {
    setRefreshTick((t) => t + 1);
    if (user) {
      loadProfile();
    }
  }, [loadProfile, user]);

  const value = {
    user,
    userId: user?.id || null,
    isAuthenticated: Boolean(user),
    authLoading,
    signIn,
    signUp,
    signOut,
    clearSessionState,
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
