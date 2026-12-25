import React, { useEffect } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  Award,
  Bell,
  BookOpen,
  CalendarClock,
  ClipboardCheck,
  Download,
  FilePlus2,
  GraduationCap,
  HardDrive,
  Home,
  Menu,
  Moon,
  Search,
  ShieldCheck,
  Sun,
  UploadCloud,
  WifiOff,
  X,
} from "lucide-react";
import { Toaster } from "sonner";
import { useApp } from "../../context/AppContext";
import { cn } from "../../lib/format";
import { trackEvent } from "../../lib/analytics";
import { BrandMark, LogoLoader, LogoLoadingScreen } from "../common/BrandMark";
import {
  InitiativeModal,
  LeaderAvatarButton,
  LeaderInitiativePill,
  PortraitAvatar,
} from "../common/LeaderBrandingView";
import { DialogShell } from "../ui/DialogShell";
import { ContributeModal } from "../modals/ContributeModal";
import {
  BackupRestoreModal,
  GlobalSearchModal,
  InstallAppModal,
  OfflineSavedModal,
} from "../modals/UtilityModals";

const NAV_ITEMS = [
  { to: "/", label: "Home", icon: Home, end: true },
  { to: "/library", label: "Library", icon: BookOpen, end: false },
  { to: "/quizzes", label: "Quizzes", icon: ClipboardCheck, end: false },
  { to: "/timetable", label: "Timetable", icon: CalendarClock, end: false },
  { to: "/learn", label: "Learn", icon: GraduationCap, end: false },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    branding,
    loading,
    catalog,
    offlineMode,
    theme,
    toggleTheme,
    progress,
    isInstalled,
    setSearchOpen,
    drawerOpen,
    setDrawerOpen,
    initiativeOpen,
    setInitiativeOpen,
    setOfflineOpen,
    setBackupOpen,
    openContributeModal,
    triggerInstallPrompt,
  } = useApp();

  const navigate = useNavigate();
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith("/admin");

  useEffect(() => {
    if (isAdminRoute) return;
    trackEvent({
      type: "page_view",
      path: location.pathname,
      campus: progress.preferredCampus || "essikado",
    });
  }, [isAdminRoute, location.pathname, progress.preferredCampus]);

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] md:flex">
      <Toaster
        position="top-center"
        offset={{ top: 68 }}
        mobileOffset={{ top: 68 }}
        theme={theme}
        richColors
        closeButton
        toastOptions={{
          style: {
            background: "var(--surface)",
            color: "var(--text)",
            border: "1px solid var(--border)",
          },
        }}
      />

      {/* Sticky Desktop Navigation Rail */}
      <aside className="hidden md:sticky md:top-0 md:flex md:h-screen md:w-64 md:shrink-0 md:flex-col md:justify-between md:overflow-y-auto md:border-r md:border-[var(--border)] md:bg-[var(--surface)] md:p-4">
        <div className="space-y-6">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="pressable flex w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left"
          >
            {loading ? <LogoLoader size="sm" /> : <BrandMark />}
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-[var(--text)]">
                {branding.appName}
              </p>
              <p className="truncate text-[11px] text-[var(--muted)]">
                No login required
              </p>
            </div>
          </button>

          <nav aria-label="Primary navigation" className="space-y-1.5">
            {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  cn(
                    "pressable flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold",
                    isActive
                      ? "bg-[var(--accent-soft)] text-[var(--accent-soft-text)]"
                      : "text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
                  )
                }
              >
                <Icon className="h-5 w-5 shrink-0" strokeWidth={2} />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="space-y-3 border-t border-[var(--border)] pt-4">
          {branding.enabled && branding.leaderName && (
            <LeaderInitiativePill
              branding={branding}
              layout="sidebar"
              onClick={() => setInitiativeOpen(true)}
            />
          )}

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="pressable flex min-h-[44px] w-full items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)]"
          >
            <span className="inline-flex items-center gap-2">
              <Menu className="h-4 w-4" /> More & Tools
            </span>
            {isAdminRoute && (
              <span className="rounded-md bg-[var(--accent)] px-1.5 py-0.5 text-[10px] text-[var(--accent-fg)]">
                Admin
              </span>
            )}
          </button>
        </div>
      </aside>

      {/* Main Column (min-w-0 prevents child grid/text overflow from blowing out width) */}
      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="pt-safe sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-xs">
          <div className="mx-auto flex h-14 max-w-4xl items-center justify-between gap-2 px-3 sm:px-4">
            {/* Left: Mobile brand title | Desktop interactive Search trigger */}
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <button
                type="button"
                onClick={() => navigate("/")}
                className="pressable flex min-h-[44px] min-w-0 items-center gap-2 rounded-xl pr-1 md:hidden"
              >
                {loading ? <LogoLoader size="sm" /> : <BrandMark size="sm" />}
                <span className="truncate text-sm font-bold text-[var(--text)]">
                  {branding.appName}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="pressable hidden min-h-[40px] w-full max-w-sm items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 text-left text-xs text-[var(--muted)] hover:border-[var(--accent)] md:flex"
                aria-label="Search courses and materials"
              >
                <span className="inline-flex min-w-0 items-center gap-2">
                  <Search className="h-4 w-4 shrink-0" />
                  <span className="truncate">
                    Search courses, past exams, quizzes...
                  </span>
                </span>
                <kbd className="shrink-0 rounded-md border border-[var(--border)] bg-[var(--surface)] px-1.5 py-0.5 font-sans text-[10px] font-semibold text-[var(--muted)]">
                  /
                </kbd>
              </button>
            </div>

            {/* Right Actions */}
            <div className="flex shrink-0 items-center gap-1">
              {offlineMode && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--warning-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--warning-text)]">
                  <WifiOff className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Offline</span>
                </span>
              )}

              <div className="md:hidden">
                <LeaderAvatarButton
                  branding={branding}
                  onClick={() => setInitiativeOpen(true)}
                />
              </div>

              <button
                type="button"
                onClick={toggleTheme}
                className="pressable hidden h-11 w-11 items-center justify-center rounded-xl text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)] md:inline-flex"
                aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
                title={`Theme: ${theme}`}
              >
                {theme === "dark" ? (
                  <Sun className="h-5 w-5 text-[var(--highlight)]" />
                ) : (
                  <Moon className="h-5 w-5" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="pressable inline-flex h-11 w-11 items-center justify-center rounded-xl text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)] md:hidden"
                aria-label="Search courses and materials"
              >
                <Search className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="pressable inline-flex h-11 w-11 items-center justify-center rounded-xl text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" />
              </button>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="mx-auto w-full min-w-0 max-w-4xl flex-1 px-4 pb-28 pt-5 md:px-6 md:pb-14">
          {loading && catalog.courses.length === 0 ? (
            <LogoLoadingScreen />
          ) : (
            children
          )}
        </main>

        {/* Mobile Bottom Navigation Bar */}
        <nav
          aria-label="Mobile navigation"
          className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-xs md:hidden"
        >
          <div className="mx-auto grid max-w-md grid-cols-5 px-1 pt-1.5">
            {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  cn(
                    "pressable flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-0.5 text-[10px] font-semibold min-[360px]:px-1 min-[360px]:text-[11px]",
                    isActive
                      ? "text-[var(--accent)]"
                      : "text-[var(--muted)] hover:text-[var(--text)]"
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={cn(
                        "inline-flex h-7 w-11 items-center justify-center rounded-full transition-colors",
                        isActive && "bg-[var(--accent-soft)]"
                      )}
                    >
                      <Icon className="h-4.5 w-4.5" strokeWidth={2.2} />
                    </span>
                    <span className="truncate max-w-full">{label}</span>
                  </>
                )}
              </NavLink>
            ))}
          </div>
        </nav>
      </div>

      {/* Slide-Over Utility Drawer (Base UI Dialog) */}
      <DialogShell
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        title="Menu & Settings"
        variant="drawer"
        hideHeader
      >
        <div className="space-y-5 overflow-y-auto">
          <div className="flex items-center justify-between">
            <div className="flex min-w-0 items-center gap-2.5">
              <BrandMark size="sm" />
              <span className="truncate text-sm font-bold text-[var(--text)]">
                Menu & Settings
              </span>
            </div>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="pressable inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--text)]"
              aria-label="Close menu"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="space-y-1.5">
            {!isInstalled && (
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  void triggerInstallPrompt();
                }}
                className="pressable flex min-h-[44px] w-full items-center gap-3 rounded-xl bg-[var(--accent-soft)] px-3.5 py-2.5 text-left text-sm font-semibold text-[var(--accent-soft-text)]"
              >
                <Download className="h-4.5 w-4.5 shrink-0" />
                <span>Install App on Phone</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setDrawerOpen(false);
                openContributeModal();
              }}
              className="pressable flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium text-[var(--text)] hover:bg-[var(--surface-2)]"
            >
              <FilePlus2 className="h-4.5 w-4.5 shrink-0 text-[var(--accent)]" />
              <span>Contribute Past Paper / Quiz</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setDrawerOpen(false);
                navigate("/timetable#reminders");
              }}
              className="pressable flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium text-[var(--text)] hover:bg-[var(--surface-2)]"
            >
              <Bell className="h-4.5 w-4.5 shrink-0 text-[var(--accent)]" />
              <span>Push Study Reminders</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setDrawerOpen(false);
                setOfflineOpen(true);
              }}
              className="pressable flex min-h-[44px] w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm font-medium text-[var(--text)] hover:bg-[var(--surface-2)]"
            >
              <span className="inline-flex items-center gap-3">
                <HardDrive className="h-4.5 w-4.5 shrink-0 text-[var(--accent)]" />
                <span>Offline Saved</span>
              </span>
              <span className="tabular-nums rounded-full bg-[var(--surface-2)] px-2.5 py-0.5 text-xs font-semibold text-[var(--muted)]">
                {progress.pinnedResourceIds.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setDrawerOpen(false);
                setBackupOpen(true);
              }}
              className="pressable flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium text-[var(--text)] hover:bg-[var(--surface-2)]"
            >
              <UploadCloud className="h-4.5 w-4.5 shrink-0 text-[var(--accent)]" />
              <span>Backup & Restore Progress</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="pressable flex min-h-[44px] w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm font-medium text-[var(--text)] hover:bg-[var(--surface-2)]"
            >
              <span className="inline-flex items-center gap-3">
                {theme === "dark" ? (
                  <Sun className="h-4.5 w-4.5 shrink-0 text-[var(--highlight)]" />
                ) : (
                  <Moon className="h-4.5 w-4.5 shrink-0 text-[var(--accent)]" />
                )}
                <span>Appearance</span>
              </span>
              <span className="text-xs font-semibold capitalize text-[var(--muted)]">
                {theme}
              </span>
            </button>

            {branding.enabled && branding.leaderName && (
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  setInitiativeOpen(true);
                }}
                className="pressable flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium text-[var(--text)] hover:bg-[var(--surface-2)]"
              >
                <Award className="h-4.5 w-4.5 shrink-0 text-[var(--accent)]" />
                <span>About This Initiative</span>
              </button>
            )}

            <div className="my-2 border-t border-[var(--border)] pt-2">
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  navigate("/admin");
                }}
                className="pressable flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold text-[var(--text)] hover:bg-[var(--surface-2)]"
              >
                <ShieldCheck className="h-4.5 w-4.5 shrink-0 text-[var(--accent)]" />
                <span>Admin Desk (Upload & Brand)</span>
              </button>
            </div>
          </div>
        </div>

        {branding.enabled && branding.leaderName && (
          <div className="flex items-center gap-2.5 border-t border-[var(--border)] pb-12 pt-3 text-xs text-[var(--muted)]">
            <PortraitAvatar
              src={branding.portraitUrl}
              alt={branding.leaderName}
              className="h-8 w-8 rounded-full object-cover object-top ring-1 ring-[var(--border)]"
              fallbackIconClass="h-4 w-4"
            />
            <p className="min-w-0 font-medium leading-relaxed">
              {branding.attributionLabel}{" "}
              <span className="font-semibold text-[var(--text)]">
                {branding.leaderName}
              </span>
            </p>
          </div>
        )}
      </DialogShell>

      {/* Utility Modals */}
      <GlobalSearchModal />
      <ContributeModal />
      <InstallAppModal />
      <OfflineSavedModal />
      <BackupRestoreModal />
      <InitiativeModal
        open={initiativeOpen}
        onClose={() => setInitiativeOpen(false)}
        branding={branding}
      />
    </div>
  );
}
