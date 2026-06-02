import React, { useState, useEffect, useMemo } from "react";
import { 
  BookOpen, Lock, Mail, User as UserIcon, LogIn, ArrowRight, ShieldAlert, 
  HelpCircle, Sparkles, RefreshCcw, Landmark, Phone, ArrowLeft, ArrowUpRight 
} from "lucide-react";
import { db } from "./services/db";
import { User, Role } from "./types";

// Import custom views
import LandingPage from "./components/LandingPage";
import Layout from "./components/Layout";
import LibrarianDashboard from "./components/LibrarianDashboard";
import UserDashboard from "./components/UserDashboard";
import BookManagement from "./components/BookManagement";
import LibrarianApprovalsView from "./components/LibrarianApprovalsView";
import LibrarianMembersView from "./components/LibrarianMembersView";
import ImportCenterView from "./components/ImportCenterView";
import AnnouncementsView from "./components/AnnouncementsView";
import ReportsView from "./components/ReportsView";
import FineManagement from "./components/FineManagement";
import MyFines from "./components/MyFines";

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [viewState, setViewState] = useState<"landing" | "login" | "dashboard">("landing");
  
  // Tab Routing
  const [activeTab, setActiveTab] = useState<string>("user-dashboard");
  
  // Auth Form Controls
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authName, setAuthName] = useState("");
  const [authPhone, setAuthPhone] = useState("");
  const [preSelectedRole, setPreSelectedRole] = useState<"librarian" | "user" | null>(null);
  
  // UI States
  const [authError, setAuthError] = useState("");
  const [resetFinished, setResetFinished] = useState(false);
  const [showRoleDenied, setShowRoleDenied] = useState<string | null>(null);

  // Trigger state for refreshing lists
  const [globalTrigger, setGlobalTrigger] = useState(0);

  // Load active session from DB at boot time
  useEffect(() => {
    db.initDB(); // make sure seeder completes
    const session = db.getCurrentUser();
    if (session) {
      setCurrentUser(session);
      setViewState("dashboard");
      // Route after login rules
      if (session.role === Role.librarian) {
        setActiveTab("analytics");
      } else {
        setActiveTab("user-dashboard");
      }
    }
  }, []);

  // Pre-seed popular books for Landing Page carousel grid
  const landingPopularBooks = useMemo(() => {
    const list = db.getBooks();
    return list.slice(10, 14); // diverse set of items
  }, [globalTrigger]);

  // Auth Submit Handlers
  const handleAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");

    if (isRegisterMode) {
      if (!authEmail || !authName) {
        setAuthError("Email and Name are required fields.");
        return;
      }
      const res = db.register(authEmail, authName, authPhone, preSelectedRole === "librarian");
      if (typeof res === "string") {
        setAuthError(res);
      } else {
        setCurrentUser(res);
        setViewState("dashboard");
        setActiveTab(res.role === Role.librarian ? "analytics" : "user-dashboard");
        resetAuthForm();
      }
    } else {
      if (!authEmail) {
        setAuthError("Please input your login email coordinates.");
        return;
      }
      
      const res = db.login(authEmail, authPassword);
      if (typeof res === "string") {
        setAuthError(res);
      } else {
        setCurrentUser(res);
        setViewState("dashboard");
        setActiveTab(res.role === Role.librarian ? "analytics" : "user-dashboard");
        resetAuthForm();
      }
    }
  };

  const resetAuthForm = () => {
    setAuthEmail("");
    setAuthPassword("");
    setAuthName("");
    setAuthPhone("");
    setAuthError("");
  };

  const handleLogout = () => {
    db.logout();
    setCurrentUser(null);
    setViewState("landing");
  };

  const handleResetAll = () => {
    db.resetData();
    setGlobalTrigger(t => t + 1);
    
    // Settle logged states
    const session = db.getCurrentUser();
    if (session) {
      setCurrentUser(session);
    } else {
      setCurrentUser(null);
      setViewState("landing");
    }
    
    setResetFinished(true);
    setTimeout(() => setResetFinished(false), 3000);
  };

  const handleQuickLogin = (role: "librarian" | "user") => {
    setViewState("login");
    setIsRegisterMode(false);
    setPreSelectedRole(role);
    if (role === "librarian") {
      setAuthEmail("librarian@library.com");
      setAuthPassword("librarian");
    } else {
      setAuthEmail("user@library.com");
      setAuthPassword("user");
    }
  };

  // ROLEGUARD IMPLEMENTATION
  // Array of keys reserved purely for Librarian capabilities
  const librarianReservedTabs = ["analytics", "books", "approvals", "fines", "members", "import", "reports"];

  useEffect(() => {
    if (currentUser) {
      const isLibrarianTab = librarianReservedTabs.includes(activeTab);
      if (isLibrarianTab && currentUser.role !== Role.librarian) {
        // Intercept and block access!
        setShowRoleDenied(activeTab);
        setActiveTab("user-dashboard"); // Force back safely to user cabinet
        setTimeout(() => setShowRoleDenied(null), 4000);
      }
    }
  }, [activeTab, currentUser]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between relative overflow-hidden z-10">
      {/* Background Mesh Gradients */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-indigo-600/15 blur-[125px]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-emerald-600/10 blur-[125px]"></div>
        <div className="absolute top-[30%] left-[40%] w-[40%] h-[40%] rounded-full bg-blue-500/8 blur-[125px]"></div>
      </div>
      <div className="relative z-10 w-full min-h-screen flex flex-col justify-between">
      {/* 1. LANDING PAGE STREAM */}
      {viewState === "landing" && (
        <LandingPage 
          onLoginClick={(role) => {
            if (role) {
              handleQuickLogin(role);
            } else {
              setViewState("login");
              setIsRegisterMode(false);
              resetAuthForm();
            }
          }}
          popularBooks={landingPopularBooks}
        />
      )}

      {/* 2. AUTH REGULATION GATEWAY (SaaS LOGIN) */}
      {viewState === "login" && (
        <div className="min-h-screen bg-transparent flex flex-col justify-center py-12 px-6" id="auth-portal">
          <div className="mx-auto w-full max-w-md">
            
            {/* Logo */}
            <div className="text-center mb-8">
              <button 
                onClick={() => setViewState("landing")} 
                className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white font-semibold mb-4 transition-colors cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" /> Return to landing platform
              </button>
              <div className="h-12 w-12 mx-auto rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-lg shadow-indigo-500/25 mb-3">
                <BookOpen className="h-6 w-6" />
              </div>
              <h2 className="font-display text-2xl font-extrabold text-white tracking-tight">
                {isRegisterMode ? "Create your Member Cabinet" : "Sign In to LibraryOS"}
              </h2>
              <p className="text-xs text-slate-400 mt-2">
                Configure your shelf coordinates, request borrowings, and pay dues.
              </p>
            </div>

            {/* Quick Demo Credentials Help Info */}
            {!isRegisterMode && (
              <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-xl p-4 mb-4 text-left shadow-lg">
                <span className="text-[9px] uppercase tracking-wider font-mono bg-indigo-500/20 text-indigo-300 px-2 py-0.5 rounded font-bold">PRE-SEEDED DEMO CREDENTIALS</span>
                <p className="text-[10px] text-slate-400 mt-2 leading-relaxed">
                  Log in instantly with the seeded databases below to test features:
                </p>
                <div className="grid grid-cols-2 gap-2 mt-3 text-[10px] font-mono leading-normal">
                  <button 
                    onClick={() => handleQuickLogin("librarian")}
                    className="p-2 bg-white/5 border border-white/10 rounded-lg hover:bg-white/10 text-left text-slate-300 hover:border-indigo-400 transition-colors cursor-pointer"
                  >
                    <span className="font-bold text-white block">Librarian Access</span>
                    <span>librarian@library.com</span>
                    <span className="text-[9px] block text-slate-500 mt-1">Pass: librarian</span>
                  </button>
                  <button 
                    onClick={() => handleQuickLogin("user")}
                    className="p-2 bg-white/5 border border-white/10 rounded-lg hover:bg-white/10 text-left text-slate-300 hover:border-indigo-400 transition-colors cursor-pointer"
                  >
                    <span className="font-bold text-white block">User Member Access</span>
                    <span>user@library.com</span>
                    <span className="text-[9px] block text-slate-500 mt-1">Pass: user</span>
                  </button>
                </div>
              </div>
            )}

            {/* Auth Form card */}
            <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6 shadow-xl text-left">
              <form onSubmit={handleAuthSubmit} className="space-y-4">
                
                {isRegisterMode && (
                  <div>
                    <label className="text-[10px] font-mono font-semibold text-slate-400 block mb-1">FULL LEGAL NAME *</label>
                    <div className="relative">
                      <UserIcon className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                      <input 
                        required
                        type="text" 
                        value={authName}
                        onChange={e => setAuthName(e.target.value)}
                        placeholder="e.g. Alex Harrison"
                        className="w-full text-xs border border-white/10 rounded-lg pl-10 pr-3 py-2.5 outline-none focus:border-indigo-500"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="text-[10px] font-mono font-semibold text-slate-400 block mb-1">EMAIL ADDRESS *</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                    <input 
                      required
                      type="email" 
                      value={authEmail}
                      onChange={e => setAuthEmail(e.target.value)}
                      placeholder="e.g. alex@university.edu"
                      className="w-full text-xs border border-white/10 rounded-lg pl-10 pr-3 py-2.5 outline-none focus:border-indigo-500 font-sans"
                    />
                  </div>
                </div>

                {isRegisterMode && (
                  <div>
                    <label className="text-[10px] font-mono font-semibold text-slate-400 block mb-1">MOBILE CONTACT (PHONE)</label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                      <input 
                        type="text" 
                        value={authPhone}
                        onChange={e => setAuthPhone(e.target.value)}
                        placeholder="e.g. 555-0811"
                        className="w-full text-xs border border-white/10 rounded-lg pl-10 pr-3 py-2.5 outline-none focus:border-indigo-500"
                      />
                    </div>
                  </div>
                )}

                {/* Password field only shown for seeded testing profile logs */}
                {!isRegisterMode && (
                  <div>
                    <label className="text-[10px] font-mono font-semibold text-slate-400 block mb-1">PASSWORD (OPTIONAL OVERRIDE)</label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                      <input 
                        type="password" 
                        value={authPassword}
                        onChange={e => setAuthPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full text-xs border border-white/10 rounded-lg pl-10 pr-3 py-2.5 outline-none focus:border-indigo-500 font-sans"
                      />
                    </div>
                  </div>
                )}

                {/* Librarian Staff Box for Sign Up */}
                {isRegisterMode && (
                  <div className="flex items-center gap-2 border-t pt-3 border-white/10">
                    <input 
                      type="checkbox" 
                      id="signing_librarian" 
                      checked={preSelectedRole === "librarian"}
                      onChange={e => setPreSelectedRole(e.target.checked ? "librarian" : "user")}
                      className="h-4 w-4 rounded-sm border-white/20 bg-white/5 text-indigo-600 focus:ring-indigo-500" 
                    />
                    <label htmlFor="signing_librarian" className="text-xs font-semibold text-slate-300">Apply for Librarian Administrator privileges</label>
                  </div>
                )}

                {/* Errors display */}
                {authError && (
                  <div className="bg-red-950/50 border border-red-500/30 rounded-lg p-3 text-red-300 text-xs font-semibold flex items-start gap-1.5 leading-normal">
                    <ShieldAlert className="h-4 w-4 shrink-0 text-red-400" />
                    <span>{authError}</span>
                  </div>
                )}

                <button 
                  type="submit" 
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs py-3 rounded-lg flex items-center justify-center gap-1.5 shadow-lg shadow-indigo-500/25 hover:shadow-xl hover:shadow-indigo-500/40 transition-all cursor-pointer"
                >
                  {isRegisterMode ? "Confirm Registration" : "Authenticate Account"} <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              {/* Toggler */}
              <div className="mt-4 text-center border-t border-white/10 pt-4 text-xs">
                <button 
                  onClick={() => {
                    setIsRegisterMode(!isRegisterMode);
                    setAuthError("");
                  }} 
                  className="text-slate-400 hover:text-white font-semibold hover:underline cursor-pointer"
                >
                  {isRegisterMode ? "Already possess an account? Sign In" : "Unregistered? Create Student Membership"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. SIGNED IN SYSTEM ENVIRONMENT LAYOUT */}
      {viewState === "dashboard" && currentUser && (
        <Layout 
          user={currentUser} 
          onLogout={handleLogout}
          onResetAll={handleResetAll}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
        >
          {/* Dynamic tabs portals rendering */}
          {activeTab === "analytics" && <LibrarianDashboard onNavigateTab={setActiveTab} users={db.getUsers()} books={db.getBooks()} />}
          {activeTab === "books" && <BookManagement />}
          {activeTab === "approvals" && <LibrarianApprovalsView />}
          {activeTab === "fines" && <FineManagement />}
          {activeTab === "members" && <LibrarianMembersView />}
          {activeTab === "import" && <ImportCenterView />}
          {activeTab === "announcements" && <AnnouncementsView userRole={currentUser.role} />}
          {activeTab === "reports" && <ReportsView />}

          {/* User Specific Tabs */}
          {activeTab === "user-dashboard" && <UserDashboard user={currentUser} onNavigateTab={setActiveTab} />}
          {activeTab === "user-fines" && <MyFines user={currentUser} onNavigateTab={setActiveTab} />}
          {activeTab === "user-browse" && <UserDashboard user={currentUser} onNavigateTab={setActiveTab} />} {/* redirects render directly with search drawers */}
          {activeTab === "user-history" && <ReportsView />}
          {activeTab === "user-notifs" && <AnnouncementsView userRole={currentUser.role} />}
        </Layout>
      )}

      {/* 4. OVERLAYS (ALERT NOTICES) */}
      {showRoleDenied && (
        <div className="fixed bottom-6 right-6 bg-red-900 text-white rounded-xl border border-red-800 p-4 shadow-2xl max-w-sm flex items-start gap-3 z-50 animate-bounce text-left leading-normal">
          <ShieldAlert className="h-8 w-8 text-red-400 shrink-0 mt-0.5" />
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider font-mono">RoleGuard Security Block</h4>
            <p className="text-[10px] text-red-200 mt-1">
              You are signed in under Student Member permissions. Access to the librarian control path "{showRoleDenied}" has been audited and blocked.
            </p>
          </div>
        </div>
      )}

      {resetFinished && (
        <div className="fixed bottom-6 left-6 bg-slate-900/90 backdrop-blur-md border border-white/10 rounded-xl text-white p-4 max-w-xs flex items-center gap-2 z-50 animate-in slide-in-from-bottom-4 shadow-2xl text-left leading-normal">
          <RefreshCcw className="h-5 w-5 text-indigo-400 shrink-0 animate-spin" />
          <span className="text-xs font-semibold text-slate-200">Factory Database restored with default assets (50 users, 500 books).</span>
        </div>
      )}
      </div>
    </div>
  );
}
