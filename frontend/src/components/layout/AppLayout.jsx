import { useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  FiActivity,
  FiCalendar,
  FiCpu,
  FiGrid,
  FiHeart,
  FiLogOut,
  FiMenu,
  FiMessageSquare,
  FiSliders,
  FiUser,
  FiX,
} from "react-icons/fi";
import { useAvenour } from "../../context/AvenourContext";
import { FloatingAIAssistant } from "../ai/FloatingAIAssistant";
import { ConnectionStatusPopover } from "../common/ConnectionStatusPopover";

const NAV_ITEMS = [
  { label: "Dashboard", path: "/", icon: FiGrid },
  { label: "Lifestyle Integration", path: "/lifestyle", icon: FiCalendar },
  { label: "Human Digital Twin", path: "/digital-twin", icon: FiCpu },
  { label: "Body Systems", path: "/body-systems", icon: FiHeart },
  { label: "AI Assistant", path: "/ai-assistant", icon: FiMessageSquare },
  { label: "Profile", path: "/profile", icon: FiSliders },
];

export function AppLayout() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const { user, profile, signOut } = useAvenour();
  const location = useLocation();
  const navigate = useNavigate();

  const currentNav =
    NAV_ITEMS.find((item) => item.path === location.pathname) || NAV_ITEMS[0];

  const userName =
    profile?.personal_info?.name || user?.full_name || "Avenour Member";
  const userEmail = user?.email || "";
  const avatarUrl = profile?.personal_info?.profile_picture;

  const handleSignOut = async () => {
    await signOut();
    navigate("/signin", { replace: true });
  };

  return (
    <div className="min-h-screen bg-charcoal-950 text-slate-100 flex flex-col lg:flex-row">
      {/* Mobile Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-800/80 bg-charcoal-900/95 px-4 py-3 backdrop-blur-xl lg:hidden">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-red-500/20 border border-cyan-500/40 text-cyan-400">
            <FiActivity className="h-5 w-5" />
          </div>
          <div>
            <span className="text-sm font-bold tracking-wider text-white">
              AVENOUR
            </span>
            <p className="text-[10px] text-slate-400">Digital Twin</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setStatusOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-800 bg-charcoal-950 px-2.5 py-1.5 text-[11px] text-slate-300 hover:border-cyan-500/50 hover:text-cyan-300 transition"
            aria-label="Check system connection status"
          >
            <span className="h-2 w-2 rounded-full bg-cyan-400" />
            <span>Status</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileNavOpen((open) => !open)}
            aria-label="Toggle navigation menu"
            className="rounded-xl border border-slate-800 bg-charcoal-800 p-2 text-slate-200 hover:border-cyan-500/50"
          >
            {mobileNavOpen ? <FiX className="h-5 w-5" /> : <FiMenu className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {/* Mobile Overlay */}
      {mobileNavOpen && (
        <div
          onClick={() => setMobileNavOpen(false)}
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-slate-800/80 bg-charcoal-900/95 backdrop-blur-xl transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileNavOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center gap-3 border-b border-slate-800/80 px-6 py-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/25 via-charcoal-800 to-red-500/25 border border-cyan-500/40 text-cyan-400 shadow-glowCyan">
            <FiActivity className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-bold tracking-widest text-white">
              AVENOUR
            </h1>
            <p className="text-[11px] text-slate-400">
              Your Life. Your Body. Your Digital Twin.
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-1.5 overflow-y-auto px-3 py-5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/"}
                onClick={() => setMobileNavOpen(false)}
                className={({ isActive }) =>
                  `group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                    isActive
                      ? "bg-gradient-to-r from-cyan-500/15 via-cyan-500/5 to-transparent border border-cyan-500/35 text-cyan-300 shadow-glowCyan"
                      : "border border-transparent text-slate-400 hover:bg-charcoal-800/80 hover:text-slate-100"
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Bottom Authenticated User Panel */}
        <div className="border-t border-slate-800/80 p-4 space-y-2.5">
          <NavLink
            to="/profile"
            onClick={() => setMobileNavOpen(false)}
            className="flex items-center gap-3 rounded-xl border border-slate-800/90 bg-charcoal-950/70 p-3 hover:border-cyan-500/40 transition"
          >
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={userName}
                className="h-9 w-9 rounded-full object-cover border border-cyan-500/40"
              />
            ) : (
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-charcoal-800 border border-slate-700 text-cyan-400">
                <FiUser className="h-4 w-4" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-slate-100">
                {userName}
              </p>
              <p className="truncate text-[11px] text-slate-400">{userEmail}</p>
            </div>
          </NavLink>

          <button
            type="button"
            onClick={handleSignOut}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-800 bg-charcoal-950/70 px-3 py-2 text-xs font-medium text-slate-300 hover:border-red-500/40 hover:text-red-300 transition"
          >
            <FiLogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="hidden items-center justify-between border-b border-slate-800/70 bg-charcoal-900/40 px-8 py-4 lg:flex">
          <div>
            <p className="text-xs uppercase tracking-wider text-cyan-400/90">
              AVENOUR Lifestyle Intelligence Platform
            </p>
            <h2 className="text-lg font-semibold text-white">
              {currentNav.label}
            </h2>
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-400">
            <button
              type="button"
              onClick={() => setStatusOpen(true)}
              aria-label="Open system connection status"
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-800 bg-charcoal-900 px-3 py-1.5 text-slate-300 hover:border-cyan-500/50 hover:text-cyan-200 transition cursor-pointer"
            >
              <span className="h-2 w-2 rounded-full bg-cyan-400" />
              <span>Authenticated Session</span>
            </button>
          </div>
        </div>

        <ConnectionStatusPopover
          open={statusOpen}
          onClose={() => setStatusOpen(false)}
        />

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 pb-24">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Hide quick floating widget on the full AI Assistant page to avoid duplication */}
      {location.pathname !== "/ai-assistant" && (
        <FloatingAIAssistant
          pageTitle={currentNav.label}
          pagePath={location.pathname}
        />
      )}
    </div>
  );
}
