import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { LogOut } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { FormField, inputBaseClass } from '@/components/ui/FormField';
import { useAuth } from '@/context/AuthContext';
import { useWorkspace } from '@/context/WorkspaceContext';
import { authService } from '@/services/authService';
import { isSupabaseConfigured } from '@/services/supabaseClient';
import { CitationStyle } from '@/types/database';

const profileSchema = z.object({
  full_name: z.string().min(2, 'Enter your full name.'),
  institution: z.string().optional(),
  research_area: z.string().optional(),
  default_page_size: z.enum(['10', '25', '50']),
  citation_style: z.enum(['IEEE', 'APA']),
});

const passwordSchema = z
  .object({
    newPassword: z.string().min(8, 'Password must be at least 8 characters.'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

export const SettingsPage: React.FC = () => {
  const { user, profile, updateProfile, logout } = useAuth();
  const { hasDemoData, loadDemoData, removeDemoData, notify, loading } = useWorkspace();
  const navigate = useNavigate();

  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [confirmRemoveDemo, setConfirmRemoveDemo] = useState(false);

  const profileForm = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      full_name: profile?.full_name || '',
      institution: profile?.institution || '',
      research_area: profile?.research_area || '',
      default_page_size: String(profile?.default_page_size || 10) as '10' | '25' | '50',
      citation_style: (profile?.citation_style || 'IEEE') as CitationStyle,
    },
  });

  useEffect(() => {
    if (!profile) return;
    profileForm.reset({
      full_name: profile.full_name || '',
      institution: profile.institution || '',
      research_area: profile.research_area || '',
      default_page_size: String(profile.default_page_size || 10) as '10' | '25' | '50',
      citation_style: profile.citation_style || 'IEEE',
    });
  }, [profile, profileForm]);

  const passwordForm = useForm<z.infer<typeof passwordSchema>>({
    resolver: zodResolver(passwordSchema),
  });

  const handleSaveProfile = async (values: z.infer<typeof profileSchema>) => {
    setSavingProfile(true);
    try {
      await updateProfile({
        full_name: values.full_name.trim(),
        institution: values.institution?.trim() || '',
        research_area: values.research_area?.trim() || '',
        default_page_size: Number(values.default_page_size) as 10 | 25 | 50,
        citation_style: values.citation_style,
      });
      notify('success', 'Profile and preferences updated.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (values: z.infer<typeof passwordSchema>) => {
    setPasswordError(null);
    setSavingPassword(true);
    try {
      const res = await authService.updatePassword(values.newPassword, user?.id);
      if (res.error) {
        setPasswordError(res.error);
        return;
      }
      passwordForm.reset();
      notify('success', 'Password updated successfully.');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-[26px] font-semibold text-[#202A2A]">Settings &amp; Profile</h1>
        <p className="mt-1 text-[13px] text-[#667575]">
          Manage your researcher profile, password, preferences, and illustrative sample data.
        </p>
      </div>

      {/* Profile & Preferences */}
      <section className="rounded-md border border-[#DFE5E4] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DFE5E4] pb-3">
          <h2 className="text-[16px] font-semibold text-[#202A2A]">
            Researcher Profile &amp; Application Preferences
          </h2>
          <Badge tone={isSupabaseConfigured ? 'teal' : 'neutral'}>
            {isSupabaseConfigured ? 'Supabase PostgreSQL' : 'Local Storage Mode'}
          </Badge>
        </div>

        <form
          onSubmit={profileForm.handleSubmit(handleSaveProfile)}
          className="mt-5 space-y-4"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              label="Full Name"
              htmlFor="set-name"
              required
              error={profileForm.formState.errors.full_name?.message}
            >
              <input
                id="set-name"
                type="text"
                className={inputBaseClass}
                {...profileForm.register('full_name')}
              />
            </FormField>

            <FormField label="Email Address" htmlFor="set-email">
              <input
                id="set-email"
                type="email"
                value={user?.email || ''}
                disabled
                className={inputBaseClass}
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Institution / Affiliation" htmlFor="set-inst">
              <input
                id="set-inst"
                type="text"
                placeholder="University or Research Laboratory"
                className={inputBaseClass}
                {...profileForm.register('institution')}
              />
            </FormField>

            <FormField label="Primary Research Area" htmlFor="set-area">
              <input
                id="set-area"
                type="text"
                placeholder="e.g., Neural Engineering, Distributed Systems"
                className={inputBaseClass}
                {...profileForm.register('research_area')}
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Default Paper Library Page Size" htmlFor="set-page-size">
              <select
                id="set-page-size"
                className={inputBaseClass}
                {...profileForm.register('default_page_size')}
              >
                <option value="10">10 papers per page</option>
                <option value="25">25 papers per page</option>
                <option value="50">50 papers per page</option>
              </select>
            </FormField>

            <FormField label="Default Report Citation Format" htmlFor="set-citation">
              <select
                id="set-citation"
                className={inputBaseClass}
                {...profileForm.register('citation_style')}
              >
                <option value="IEEE">IEEE Format</option>
                <option value="APA">APA Format</option>
              </select>
            </FormField>
          </div>

          <div className="pt-2">
            <Button type="submit" loading={savingProfile}>
              Save Profile &amp; Preferences
            </Button>
          </div>
        </form>
      </section>

      {/* Password Management */}
      <section className="rounded-md border border-[#DFE5E4] bg-white p-6">
        <h2 className="border-b border-[#DFE5E4] pb-3 text-[16px] font-semibold text-[#202A2A]">
          Password Management
        </h2>

        <form
          onSubmit={passwordForm.handleSubmit(handleChangePassword)}
          className="mt-5 space-y-4"
        >
          {passwordError && (
            <div className="rounded border border-[#E7CFCF] bg-[#F8EEEE] px-3 py-2 text-[12px] text-[#A84444]">
              {passwordError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              label="New Password"
              htmlFor="set-new-pw"
              required
              hint="Minimum 8 characters."
              error={passwordForm.formState.errors.newPassword?.message}
            >
              <input
                id="set-new-pw"
                type="password"
                className={inputBaseClass}
                {...passwordForm.register('newPassword')}
              />
            </FormField>

            <FormField
              label="Confirm New Password"
              htmlFor="set-conf-pw"
              required
              error={passwordForm.formState.errors.confirmPassword?.message}
            >
              <input
                id="set-conf-pw"
                type="password"
                className={inputBaseClass}
                {...passwordForm.register('confirmPassword')}
              />
            </FormField>
          </div>

          <Button type="submit" variant="secondary" loading={savingPassword}>
            Update Password
          </Button>
        </form>
      </section>

      {/* Illustrative Sample Data Controls */}
      <section className="rounded-md border border-[#DFE5E4] bg-white p-6">
        <h2 className="border-b border-[#DFE5E4] pb-3 text-[16px] font-semibold text-[#202A2A]">
          Illustrative Sample Data
        </h2>
        <p className="mt-3 text-[13px] text-[#667575]">
          Load clearly labelled synthetic records in the EEG-Based Cognitive State Classification
          domain to inspect all comparison matrices and reports, or remove them cleanly without
          affecting your manually entered records.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          {!hasDemoData ? (
            <Button variant="secondary" onClick={() => void loadDemoData()} loading={loading}>
              Load Illustrative Demo Data
            </Button>
          ) : (
            <Button
              variant="danger"
              onClick={() => setConfirmRemoveDemo(true)}
              loading={loading}
            >
              Remove Illustrative Demo Data
            </Button>
          )}
        </div>
      </section>

      {/* Session / Logout */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-[#DFE5E4] bg-white p-6">
        <div>
          <h2 className="text-[15px] font-semibold text-[#202A2A]">Sign Out</h2>
          <p className="mt-0.5 text-[12px] text-[#667575]">
            End your current session on this browser.
          </p>
        </div>
        <Button variant="secondary" onClick={handleLogout}>
          <LogOut className="h-4 w-4 text-[#A84444]" />
          Sign Out
        </Button>
      </section>

      <ConfirmDialog
        open={confirmRemoveDemo}
        onClose={() => setConfirmRemoveDemo(false)}
        onConfirm={async () => {
          await removeDemoData();
          setConfirmRemoveDemo(false);
        }}
        title="Remove Illustrative Demo Data"
        description="Remove all records flagged as illustrative sample data? Your own manually entered projects, papers, comparisons, and research gaps will remain intact."
        confirmLabel="Remove Sample Data"
        loading={loading}
      />
    </div>
  );
};
