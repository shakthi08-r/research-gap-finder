import { AuthUser, Profile } from '@/types/database';
import { isSupabaseConfigured, supabase } from './supabaseClient';

const LOCAL_USERS_KEY = 'rgf_local_users_v1';
const LOCAL_SESSION_KEY = 'rgf_local_session_v1';
const LOCAL_PROFILES_KEY = 'rgf_local_profiles_v1';

interface LocalUserRecord {
  id: string;
  email: string;
  salt: string;
  passwordHash: string;
  createdAt: string;
}

async function hashPassword(password: string, saltHex: string): Promise<string> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: enc.encode(saltHex),
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return Array.from(new Uint8Array(derivedBits))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function generateSaltHex(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function readLocalUsers(): LocalUserRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_USERS_KEY);
    return raw ? (JSON.parse(raw) as LocalUserRecord[]) : [];
  } catch {
    return [];
  }
}

function writeLocalUsers(users: LocalUserRecord[]): void {
  localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
}

function readLocalProfiles(): Record<string, Profile> {
  try {
    const raw = localStorage.getItem(LOCAL_PROFILES_KEY);
    return raw ? (JSON.parse(raw) as Record<string, Profile>) : {};
  } catch {
    return {};
  }
}

function writeLocalProfiles(profiles: Record<string, Profile>): void {
  localStorage.setItem(LOCAL_PROFILES_KEY, JSON.stringify(profiles));
}

export interface RegisterPayload {
  email: string;
  password: string;
  fullName: string;
  institution?: string;
}

export interface AuthResult {
  user: AuthUser | null;
  requiresEmailConfirmation?: boolean;
  error?: string;
}

export const authService = {
  async getCurrentSession(): Promise<AuthUser | null> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.getSession();
      if (error || !data.session?.user) return null;
      const u = data.session.user;
      return {
        id: u.id,
        email: u.email || '',
        full_name: (u.user_metadata?.full_name as string) || '',
      };
    }

    try {
      const raw = localStorage.getItem(LOCAL_SESSION_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as AuthUser;
    } catch {
      return null;
    }
  },

  async register(payload: RegisterPayload): Promise<AuthResult> {
    const email = payload.email.trim().toLowerCase();

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signUp({
        email,
        password: payload.password,
        options: {
          data: {
            full_name: payload.fullName.trim(),
            institution: payload.institution?.trim() || '',
          },
        },
      });
      if (error) return { user: null, error: error.message };
      if (!data.user) return { user: null, error: 'Registration failed. Please try again.' };

      const requiresEmailConfirmation = !data.session;
      return {
        user: data.session
          ? {
              id: data.user.id,
              email: data.user.email || email,
              full_name: payload.fullName.trim(),
            }
          : null,
        requiresEmailConfirmation,
      };
    }

    const users = readLocalUsers();
    if (users.some((u) => u.email === email)) {
      return { user: null, error: 'An account with this email address already exists.' };
    }

    const id = crypto.randomUUID();
    const salt = generateSaltHex();
    const passwordHash = await hashPassword(payload.password, salt);
    const now = new Date().toISOString();

    users.push({ id, email, salt, passwordHash, createdAt: now });
    writeLocalUsers(users);

    const profiles = readLocalProfiles();
    profiles[id] = {
      id,
      email,
      full_name: payload.fullName.trim(),
      institution: payload.institution?.trim() || '',
      research_area: '',
      default_page_size: 10,
      citation_style: 'IEEE',
      created_at: now,
      updated_at: now,
    };
    writeLocalProfiles(profiles);

    const authUser: AuthUser = { id, email, full_name: payload.fullName.trim() };
    localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(authUser));
    return { user: authUser };
  },

  async login(emailInput: string, password: string): Promise<AuthResult> {
    const email = emailInput.trim().toLowerCase();

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return { user: null, error: error.message };
      if (!data.user) return { user: null, error: 'Invalid credentials.' };
      return {
        user: {
          id: data.user.id,
          email: data.user.email || email,
          full_name: (data.user.user_metadata?.full_name as string) || '',
        },
      };
    }

    const users = readLocalUsers();
    const record = users.find((u) => u.email === email);
    if (!record) {
      return { user: null, error: 'Invalid email address or password.' };
    }

    const candidateHash = await hashPassword(password, record.salt);
    if (candidateHash !== record.passwordHash) {
      return { user: null, error: 'Invalid email address or password.' };
    }

    const profiles = readLocalProfiles();
    const authUser: AuthUser = {
      id: record.id,
      email: record.email,
      full_name: profiles[record.id]?.full_name || '',
    };
    localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(authUser));
    return { user: authUser };
  },

  async logout(): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
      return;
    }
    localStorage.removeItem(LOCAL_SESSION_KEY);
  },

  async requestPasswordReset(emailInput: string): Promise<{ error?: string; message?: string }> {
    const email = emailInput.trim().toLowerCase();
    if (isSupabaseConfigured && supabase) {
      const redirectTo = `${window.location.origin}/reset-password`;
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
      if (error) return { error: error.message };
      return {
        message: 'If an account matches this email, password recovery instructions have been sent.',
      };
    }

    return {
      error:
        'Email-based password reset requires Supabase Authentication. Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY, or update your password from Settings while signed in.',
    };
  },

  async updatePassword(newPassword: string, userId?: string): Promise<{ error?: string }> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) return { error: error.message };
      return {};
    }

    if (!userId) return { error: 'Not authenticated.' };
    const users = readLocalUsers();
    const idx = users.findIndex((u) => u.id === userId);
    if (idx === -1) return { error: 'User account not found.' };

    const salt = generateSaltHex();
    const passwordHash = await hashPassword(newPassword, salt);
    users[idx] = { ...users[idx], salt, passwordHash };
    writeLocalUsers(users);
    return {};
  },

  async getProfile(user: AuthUser): Promise<Profile> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      if (!error && data) {
        return data as Profile;
      }

      const fallback: Profile = {
        id: user.id,
        email: user.email,
        full_name: user.full_name || '',
        institution: '',
        research_area: '',
        default_page_size: 10,
        citation_style: 'IEEE',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const { data: inserted } = await supabase
        .from('profiles')
        .upsert(fallback, { onConflict: 'id' })
        .select()
        .single();

      return (inserted as Profile) || fallback;
    }

    const profiles = readLocalProfiles();
    if (profiles[user.id]) {
      return profiles[user.id];
    }

    const now = new Date().toISOString();
    const created: Profile = {
      id: user.id,
      email: user.email,
      full_name: user.full_name || '',
      institution: '',
      research_area: '',
      default_page_size: 10,
      citation_style: 'IEEE',
      created_at: now,
      updated_at: now,
    };
    profiles[user.id] = created;
    writeLocalProfiles(profiles);
    return created;
  },

  async updateProfile(
    userId: string,
    updates: Partial<
      Pick<Profile, 'full_name' | 'institution' | 'research_area' | 'default_page_size' | 'citation_style'>
    >
  ): Promise<Profile> {
    const now = new Date().toISOString();

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('profiles')
        .update({ ...updates, updated_at: now })
        .eq('id', userId)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data as Profile;
    }

    const profiles = readLocalProfiles();
    const existing = profiles[userId];
    if (!existing) throw new Error('Profile not found.');
    const updated: Profile = { ...existing, ...updates, updated_at: now };
    profiles[userId] = updated;
    writeLocalProfiles(profiles);

    const sessionRaw = localStorage.getItem(LOCAL_SESSION_KEY);
    if (sessionRaw) {
      const session = JSON.parse(sessionRaw) as AuthUser;
      session.full_name = updated.full_name;
      localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(session));
    }
    return updated;
  },
};
