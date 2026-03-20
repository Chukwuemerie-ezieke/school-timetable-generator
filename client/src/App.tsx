import { Switch, Route, Router, Link, useLocation } from "wouter";
import { useHashLocation } from "wouter/use-hash-location";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";
import { Toaster } from "@/components/ui/toaster";
import { useState, useEffect } from "react";
import {
  Settings,
  Calendar,
  LayoutGrid,
  Download,
  GraduationCap,
  BookOpen,
  Users,
  ClipboardList,
  Menu,
  X,
} from "lucide-react";
import SetupPage from "./pages/setup";
import TimetablePage from "./pages/timetable";
import MasterViewPage from "./pages/master-view";
import ExportPage from "./pages/export";
import NotFound from "./pages/not-found";
import { PerplexityAttribution } from "./components/PerplexityAttribution";

function SchoolLogo() {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-9 h-9"
      aria-label="The Incubators Secondary Academy Logo"
    >
      <rect width="40" height="40" rx="8" fill="hsl(145, 63%, 32%)" />
      <path
        d="M20 6L8 14v4h24v-4L20 6z"
        fill="white"
        opacity="0.95"
      />
      <rect x="10" y="20" width="4" height="10" rx="1" fill="white" opacity="0.9" />
      <rect x="18" y="20" width="4" height="10" rx="1" fill="white" opacity="0.9" />
      <rect x="26" y="20" width="4" height="10" rx="1" fill="white" opacity="0.9" />
      <rect x="7" y="31" width="26" height="3" rx="1" fill="white" opacity="0.95" />
      <circle cx="20" cy="12" r="2" fill="hsl(145, 63%, 32%)" />
    </svg>
  );
}

const navItems = [
  { path: "/", icon: Settings, label: "Setup", description: "Configure classes & teachers" },
  { path: "/timetable", icon: Calendar, label: "Timetable", description: "View & edit schedules" },
  { path: "/master", icon: LayoutGrid, label: "Master View", description: "All classes overview" },
  { path: "/export", icon: Download, label: "Export", description: "PDF, Excel & CSV" },
];

function AppLayout() {
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed lg:static inset-y-0 left-0 z-50
          w-64 flex flex-col
          bg-[hsl(var(--sidebar))] border-r border-[hsl(var(--sidebar-border))]
          transform transition-transform duration-200
          ${mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
        `}
      >
        {/* Header */}
        <div className="p-4 border-b border-[hsl(var(--sidebar-border))]">
          <div className="flex items-center gap-3">
            <SchoolLogo />
            <div className="min-w-0">
              <h1 className="text-sm font-semibold text-[hsl(var(--sidebar-foreground))] leading-tight truncate">
                The Incubators Academy
              </h1>
              <p className="text-xs text-[hsl(var(--muted-foreground))] truncate">
                Ufuma, Anambra State
              </p>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => {
            const isActive = location === item.path;
            return (
              <Link
                key={item.path}
                href={item.path}
                onClick={() => setMobileOpen(false)}
                data-testid={`nav-${item.label.toLowerCase().replace(/\s/g, "-")}`}
              >
                <div
                  className={`
                    flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm cursor-pointer
                    transition-colors duration-150
                    ${
                      isActive
                        ? "bg-[hsl(var(--sidebar-primary))] text-[hsl(var(--sidebar-primary-foreground))] font-medium"
                        : "text-[hsl(var(--sidebar-foreground))] hover:bg-[hsl(var(--sidebar-accent))]"
                    }
                  `}
                >
                  <item.icon className="w-4 h-4 shrink-0" />
                  <div>
                    <div className="leading-tight">{item.label}</div>
                    <div
                      className={`text-xs mt-0.5 ${
                        isActive ? "opacity-80" : "text-[hsl(var(--muted-foreground))]"
                      }`}
                    >
                      {item.description}
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="p-3 border-t border-[hsl(var(--sidebar-border))]">
          <div className="text-xs text-[hsl(var(--muted-foreground))] text-center">
            First Term, 2025/2026
          </div>
          <div className="mt-2">
            <PerplexityAttribution />
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Mobile header */}
        <div className="lg:hidden flex items-center gap-3 px-4 py-3 border-b bg-[hsl(var(--card))]">
          <button
            onClick={() => setMobileOpen(true)}
            className="p-1.5 rounded-md hover:bg-[hsl(var(--accent))]"
            data-testid="button-mobile-menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <SchoolLogo />
            <span className="text-sm font-semibold">Timetable Generator</span>
          </div>
        </div>

        {/* Content area */}
        <div className="flex-1 overflow-y-auto">
          <Switch>
            <Route path="/" component={SetupPage} />
            <Route path="/timetable" component={TimetablePage} />
            <Route path="/master" component={MasterViewPage} />
            <Route path="/export" component={ExportPage} />
            <Route component={NotFound} />
          </Switch>
        </div>
      </main>
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Router hook={useHashLocation}>
        <AppLayout />
      </Router>
      <Toaster />
    </QueryClientProvider>
  );
}

export default App;
