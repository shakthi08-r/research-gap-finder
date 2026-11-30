import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AuthUser, Profile } from '@/types/database';
import { authService, RegisterPayload } from '@/services/authService';
import { isSupabaseConfigured, supabase } from '@/services/supabaseClient';

interface AuthContextValue {
  user: AuthUser | null;
  profile: Profile | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ error?: string }>;
  register: (
    payload: RegisterPayload
  ) => Promise<{ error?: string; requiresEmailConfirmation?: boolean }>;
  logout: () => Promise<void>;
  updateProfile: (
    updates: Partial<
      Pick<Profile, 'full_name' | 'institution' | 'research_area' | 'default_page_size' | 'citation_style'>
    >
  ) => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadUserProfile = useCallback(async (authUser: AuthUser | null) => {
    if (!authUser) {
      setProfile(null);
      return;
    }
    try {
      const prof = await authService.getProfile(authUser);
      setProfile(prof);
    } catch {
      setProfile(null);
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    async function init() {
      try {
        const sessionUser = await authService.getCurrentSession();
        if (!mounted) return;
        setUser(sessionUser);
        await loadUserProfile(sessionUser);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    init();

    if (isSupabaseConfigured && supabase) {
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        if (!mounted) return;
        const nextUser: AuthUser | null = session?.user
          ? {
              id: session.user.id,
              email: session.user.email || '',
              full_name: (session.user.user_metadata?.full_name as string) || '',
            }
          : null;
        setUser(nextUser);
        void loadUserProfile(nextUser);
      });

      return () => {
        mounted = false;
        subscription.unsubscribe();
      };
    }

    return () => {
      mounted = false;
    };
  }, [loadUserProfile]);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await authService.login(email, password);
      if (res.error) return { error: res.error };
      setUser(res.user);
      await loadUserProfile(res.user);
      return {};
    },
    [loadUserProfile]
  );

  const register = useCallback(
    async (payload: RegisterPayload) => {
      const res = await authService.register(payload);
      if (res.error) return { error: res.error };
      if (res.user) {
        setUser(res.user);
        await loadUserProfile(res.user);
      }
      return { requiresEmailConfirmation: res.requiresEmailConfirmation };
    },
    [loadUserProfile]
  );

  const logout = useCallback(async () => {
    await authService.logout();
    setUser(null);
    setProfile(null);
  }, []);

  const updateProfile = useCallback(
    async (
      updates: Partial<
        Pick<
          Profile,
          'full_name' | 'institution' | 'research_area' | 'default_page_size' | 'citation_style'
        >
      >
    ) => {
      if (!user) return;
      const updated = await authService.updateProfile(user.id, updates);
      setProfile(updated);
    },
    [user]
  );

  const refreshProfile = useCallback(async () => {
    await loadUserProfile(user);
  }, [loadUserProfile, user]);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        login,
        register,
        logout,
        updateProfile,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
