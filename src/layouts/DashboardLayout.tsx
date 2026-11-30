import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Bell,
  BookOpen,
  Database,
  FileBarChart2,
  FolderKanban,
  GitCompare,
  LayoutDashboard,
  LogOut,
  LucideIcon,
  Menu,
  Search,
  Settings,
  Table2,
  User,
  X,
} from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { ToastContainer } from '@/components/ui/ToastContainer';
import { useAuth } from '@/context/AuthContext';
import { useWorkspace } from '@/context/WorkspaceContext';
import { isSupabaseConfigured } from '@/services/supabaseClient';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
}

const navItems: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/projects', label: 'Research Projects', icon: FolderKanban },
  { to: '/papers', label: 'Paper Library', icon: BookOpen },
  { to: '/matrix', label: 'Literature Matrix', icon: Table2 },
  { to: '/compare', label: 'Comparative Analysis', icon: GitCompare },
  { to: '/datasets', label: 'Dataset Comparison', icon: Database },
  { to: '/gaps', label: 'Research Gaps', icon: AlertTriangle },
  { to: '/reports', label: 'Reports', icon: FileBarChart2 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export const DashboardLayout: React.FC = () => {
  const { user, profile, logout } = useAuth();
  const {
    data,
    activeProjectId,
    setActiveProjectId,
    notifications,
    loading,
  } = useWorkspace();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setSearchFocused(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 2) return null;

    const papers = data.papers
      .filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.authors.toLowerCase().includes(q) ||
          p.domain.toLowerCase().includes(q)
      )
      .slice(0, 4);

    const projects = data.projects
      .filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.domain.toLowerCase().includes(q)
      )
      .slice(0, 3);

    const gaps = data.gaps
      .filter(
        (g) =>
          g.title.toLowerCase().includes(q) ||
          g.description.toLowerCase().includes(q)
      )
      .slice(0, 3);

    return { papers, projects, gaps };
  }, [searchQuery, data.papers, data.projects, data.gaps]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const displayName = profile?.full_name?.trim() || user?.email || 'Researcher';

  const SidebarContent = (
    <div className="flex h-full flex-col bg-white border-r border-[#DFE5E4]">
      <div className="flex h-14 items-center justify-between border-b border-[#DFE5E4] px-4">
        <Link to="/dashboard" onClick={() => setMobileMenuOpen(false)}>
          <BrandLogo />
        </Link>
        <button
          type="button"
          className="rounded p-1 text-[#667575] hover:bg-[#F7F8F8] lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation menu"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Workspace navigation">
        <ul className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 rounded px-3 py-2 text-[13px] font-medium transition-colors ${
                      isActive
                        ? 'bg-[#EAF3F1] text-[#155E59]'
                        : 'text-[#667575] hover:bg-[#F7F8F8] hover:text-[#202A2A]'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                  <span>{item.label}</span>
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-[#DFE5E4] px-4 py-3">
        <p className="text-[11px] font-medium text-[#667575]">
          {isSupabaseConfigured ? 'Supabase PostgreSQL' : 'Local Storage Mode'}
        </p>
        <p className="mt-0.5 text-[11px] text-[#929C9B]">
          {isSupabaseConfigured
            ? 'Cloud persistence enabled'
            : 'Configure .env for Supabase sync'}
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7F8F8] text-[#202A2A]">
      {/* Fixed Desktop Sidebar */}
      <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-60 lg:block">
        {SidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div
          className="no-print fixed inset-0 z-40 flex lg:hidden"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-64 max-w-[80vw]">{SidebarContent}</div>
          <div
            className="flex-1 bg-[#202A2A]/35"
            onClick={() => setMobileMenuOpen(false)}
          />
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex min-h-screen flex-col lg:pl-60">
        {/* Top Navigation Bar */}
        <header className="no-print sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-[#DFE5E4] bg-white px-4 lg:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded border border-[#DFE5E4] p-1.5 text-[#667575] hover:bg-[#F7F8F8] lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>

            {/* Current Project Selector */}
            <div className="flex items-center gap-2 min-w-0">
              <label
                htmlFor="active-project-select"
                className="hidden text-[12px] font-medium text-[#667575] sm:inline whitespace-nowrap"
              >
                Project:
              </label>
              <select
                id="active-project-select"
                value={activeProjectId}
                onChange={(e) => setActiveProjectId(e.target.value)}
                className="h-8 max-w-[200px] sm:max-w-[260px] truncate rounded border border-[#DFE5E4] bg-[#F7F8F8] px-2.5 text-[12px] font-medium text-[#202A2A] focus:border-[#155E59] focus:bg-white focus:outline-none"
              >
                <option value="all">All Research Projects ({data.projects.length})</option>
                {data.projects.map((proj) => (
                  <option key={proj.id} value={proj.id}>
                    {proj.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Search, Notifications, User Profile */}
          <div className="flex items-center gap-2.5">
            {/* Global Quick Search */}
            <div ref={searchRef} className="relative hidden md:block w-64">
              <Search className="pointer-events-none absolute left-2.5 top-2 h-4 w-4 text-[#929C9B]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                placeholder="Search papers, projects, gaps…"
                aria-label="Search workspace"
                className="h-8 w-full rounded border border-[#DFE5E4] bg-[#F7F8F8] pl-8 pr-3 text-[12px] text-[#202A2A] placeholder:text-[#929C9B] focus:border-[#155E59] focus:bg-white focus:outline-none"
              />

              {searchFocused && searchResults && (
                <div className="absolute right-0 mt-1.5 w-80 rounded-md border border-[#DFE5E4] bg-white py-2">
                  {searchResults.papers.length === 0 &&
                  searchResults.projects.length === 0 &&
                  searchResults.gaps.length === 0 ? (
                    <p className="px-3 py-2 text-[12px] text-[#667575]">
                      No matching records found.
                    </p>
                  ) : (
                    <div className="max-h-80 overflow-y-auto divide-y divide-[#DFE5E4]">
                      {searchResults.papers.length > 0 && (
                        <div className="px-3 py-1.5">
                          <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-[#929C9B]">
                            Papers
                          </p>
                          {searchResults.papers.map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => {
                                setSearchFocused(false);
                                setSearchQuery('');
                                navigate(`/papers/${p.id}`);
                              }}
                              className="block w-full truncate rounded px-2 py-1 text-left text-[12px] text-[#202A2A] hover:bg-[#EAF3F1] hover:text-[#155E59]"
                            >
                              {p.title}
                            </button>
                          ))}
                        </div>
                      )}

                      {searchResults.projects.length > 0 && (
                        <div className="px-3 py-1.5">
                          <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-[#929C9B]">
                            Projects
                          </p>
                          {searchResults.projects.map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => {
                                setSearchFocused(false);
                                setSearchQuery('');
                                navigate(`/projects/${p.id}`);
                              }}
                              className="block w-full truncate rounded px-2 py-1 text-left text-[12px] text-[#202A2A] hover:bg-[#EAF3F1] hover:text-[#155E59]"
                            >
                              {p.title}
                            </button>
                          ))}
                        </div>
                      )}

                      {searchResults.gaps.length > 0 && (
                        <div className="px-3 py-1.5">
                          <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-[#929C9B]">
                            Research Gaps
                          </p>
                          {searchResults.gaps.map((g) => (
                            <button
                              key={g.id}
                              type="button"
                              onClick={() => {
                                setSearchFocused(false);
                                setSearchQuery('');
                                navigate('/gaps');
                              }}
                              className="block w-full truncate rounded px-2 py-1 text-left text-[12px] text-[#202A2A] hover:bg-[#EAF3F1] hover:text-[#155E59]"
                            >
                              {g.title}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Notifications */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                className="relative flex h-8 w-8 items-center justify-center rounded border border-[#DFE5E4] bg-white text-[#667575] hover:bg-[#F7F8F8] hover:text-[#202A2A]"
                aria-label="Workspace notifications"
              >
                <Bell className="h-4 w-4" strokeWidth={1.75} />
                {notifications.length > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-[#A84444]" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-1.5 w-80 rounded-md border border-[#DFE5E4] bg-white">
                  <div className="border-b border-[#DFE5E4] px-3.5 py-2.5">
                    <p className="text-[12px] font-semibold text-[#202A2A]">
                      Workspace Notices ({notifications.length})
                    </p>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="px-3.5 py-4 text-[12px] text-[#667575]">
                      No pending notices.
                    </p>
                  ) : (
                    <ul className="divide-y divide-[#DFE5E4]">
                      {notifications.map((n) => (
                        <li key={n.id}>
                          <button
                            type="button"
                            onClick={() => {
                              setNotifOpen(false);
                              navigate(n.link);
                            }}
                            className="block w-full px-3.5 py-2.5 text-left hover:bg-[#F7F8F8]"
                          >
                            <p
                              className={`text-[12px] font-medium ${
                                n.severity === 'warning'
                                  ? 'text-[#A84444]'
                                  : 'text-[#202A2A]'
                              }`}
                            >
                              {n.title}
                            </p>
                            <p className="mt-0.5 text-[11px] text-[#667575]">
                              {n.description}
                            </p>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            {/* User Profile Dropdown */}
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((prev) => !prev)}
                className="flex h-8 items-center gap-2 rounded border border-[#DFE5E4] bg-white px-2.5 text-[12px] font-medium text-[#202A2A] hover:bg-[#F7F8F8]"
              >
                <User className="h-3.5 w-3.5 text-[#155E59]" />
                <span className="hidden max-w-[130px] truncate sm:inline">
                  {displayName}
                </span>
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-1.5 w-56 rounded-md border border-[#DFE5E4] bg-white py-1">
                  <div className="border-b border-[#DFE5E4] px-3.5 py-2">
                    <p className="truncate text-[12px] font-medium text-[#202A2A]">
                      {displayName}
                    </p>
                    <p className="truncate text-[11px] text-[#667575]">
                      {user?.email}
                    </p>
                  </div>
                  <Link
                    to="/settings"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2 px-3.5 py-2 text-[12px] text-[#202A2A] hover:bg-[#F7F8F8]"
                  >
                    <Settings className="h-3.5 w-3.5 text-[#667575]" />
                    Profile &amp; Settings
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 px-3.5 py-2 text-left text-[12px] text-[#A84444] hover:bg-[#F8EEEE]"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Central Content Area */}
        <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-6 lg:px-8">
          {loading && data.papers.length === 0 && data.projects.length === 0 ? (
            <div className="rounded-md border border-[#DFE5E4] bg-white px-6 py-10 text-center text-[13px] text-[#667575]">
              Loading research workspace…
            </div>
          ) : (
            <Outlet />
          )}
        </main>
      </div>

      <ToastContainer />
    </div>
  );
};
