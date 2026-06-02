import React, { useState, useEffect } from "react";
import { BookOpen, User as UserIcon, Bell, Bell as NotifIcon, LogOut, RefreshCw, ShieldCheck, Landmark, AlertCircle, Menu, X, Coins } from "lucide-react";
import { User, Notification, Role } from "../types";
import { db } from "../services/db";

interface LayoutProps {
  user: User;
  onLogout: () => void;
  onResetAll: () => void;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  children: React.ReactNode;
}

export default function Layout({ user, onLogout, onResetAll, activeTab, setActiveTab, children }: LayoutProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [outstandingFine, setOutstandingFine] = useState(0);

  // Load notifications and recalculate fines
  const reloadLayoutData = () => {
    // Notifications specific to user or all
    const list = db.getNotifications().filter(n => n.userId === user.id);
    setNotifications(list);

    // Compute unpaid outstanding fines
    const activeLoans = db.getBorrows().filter(b => b.userId === user.id);
    const finesSum = activeLoans
      .filter(b => b.fineAmount > 0 && !b.finePaid)
      .reduce((sum, b) => sum + b.fineAmount, 0);
    setOutstandingFine(finesSum);
  };

  useEffect(() => {
    reloadLayoutData();
    
    // Poll updates every 6 seconds to keep layout counts fresh
    const interval = setInterval(reloadLayoutData, 6000);
    return () => clearInterval(interval);
  }, [user.id, activeTab]);

  const unreadCount = notifications.filter(n => !n.read).length;

  const handleMarkAsRead = () => {
    db.markNotificationsRead(user.id);
    reloadLayoutData();
  };

  const menuItems = user.role === Role.librarian
    ? [
        { id: "analytics", label: "Analytics Hub", category: "OVERVIEW" },
        { id: "books", label: "Book Catalog", category: "LOGISTICS" },
        { id: "approvals", label: "Approvals & Returns", category: "LOGISTICS" },
        { id: "fines", label: "Fine Management", category: "LOGISTICS" },
        { id: "members", label: "Member Registry", category: "PEOPLE" },
        { id: "import", label: "Import Center", category: "SYSTEM" },
        { id: "announcements", label: "Announcements", category: "COMMUNICATION" },
        { id: "reports", label: "Resource Reports", category: "SYSTEM" }
      ]
    : [
        { id: "user-dashboard", label: "My Cabinet", category: "OVERVIEW" },
        { id: "user-fines", label: "My Fines", category: "OVERVIEW" },
        { id: "user-browse", label: "Browse Catalog", category: "DISCOVERY" },
        { id: "user-history", label: "Borrow History", category: "DISCOVERY" },
        { id: "user-notifs", label: "Bulletins & Alerts", category: "COMMUNICATION" }
      ];

  // Group menu items by category for semantic layout
  const categoriesObj: Record<string, typeof menuItems> = {};
  menuItems.forEach(item => {
    if (!categoriesObj[item.category]) categoriesObj[item.category] = [];
    categoriesObj[item.category].push(item);
  });

  return (
    <div className="min-h-screen bg-transparent flex flex-col font-sans">
      {/* Top Header */}
      <header className="h-16 border-b border-white/10 bg-white/3 backdrop-blur-xl sticky top-0 z-40 flex items-center justify-between px-6">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} 
            className="md:hidden p-1.5 rounded-lg border border-white/10 text-slate-300 hover:bg-white/5 mr-2 cursor-pointer"
          >
            {isMobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
          
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-md bg-indigo-600 text-white flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <BookOpen className="h-4 w-4" />
            </div>
            <div>
              <span className="font-display font-bold text-sm tracking-tight text-white">LibraryOS</span>
              <span className="hidden leading-none sm:inline-block ml-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 px-1.5 py-0.2 text-[9px] font-mono font-medium text-indigo-300">
                {user.role === Role.librarian ? "LIBRARIAN CONTROL" : "MEMBER GATEWAY"}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {/* Fines Alerts */}
          {user.role === Role.user && outstandingFine > 0 && (
            <div className="flex items-center gap-1.5 bg-rose-500/10 border border-rose-500/30 text-rose-300 rounded-lg px-2.5 py-1 text-[11px] font-medium animate-pulse">
              <Coins className="h-3 w-3" />
              <span>Fine Due: ${outstandingFine.toFixed(2)}</span>
            </div>
          )}

          {/* Quick reset database button for testing */}
          <button 
            onClick={() => {
              if (window.confirm("Restore factory database defaults? All borrows and modifications will reset.")) {
                onResetAll();
              }
            }}
            title="Restore default seeded data"
            className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300 border border-white/10 text-[10px] sm:text-xs flex items-center gap-1 font-mono transition-all cursor-pointer bg-white/5"
          >
            <RefreshCw className="h-3 w-3" />
            <span className="hidden sm:inline">Reset DB</span>
          </button>

          {/* Alerts Bell Dropdown */}
          <div className="relative">
            <button 
              onClick={() => {
                setShowNotifMenu(!showNotifMenu);
                if (!showNotifMenu && unreadCount > 0) {
                  // auto-mark as read
                  handleMarkAsRead();
                }
              }}
              className="p-2 rounded-lg hover:bg-white/10 relative text-slate-300 border border-white/10 transition-all cursor-pointer bg-white/5"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-rose-500 text-white font-semibold text-[9px] flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Overlay Notifications popup dropdown */}
            {showNotifMenu && (
              <div className="absolute right-0 mt-2 w-80 bg-slate-900/95 border border-white/10 rounded-xl shadow-2xl z-50 overflow-hidden backdrop-blur-xl">
                <div className="px-4 py-3 bg-white/5 border-b border-white/10 flex items-center justify-between">
                  <span className="text-xs font-bold text-white">Notifications ({notifications.length})</span>
                  {unreadCount > 0 && (
                    <button onClick={handleMarkAsRead} className="text-[10px] text-indigo-400 hover:underline cursor-pointer">Mark as Read</button>
                  )}
                </div>
                <div className="max-h-64 overflow-y-auto divide-y divide-white/5">
                  {notifications.length === 0 ? (
                    <div className="p-4 text-center text-xs text-slate-400">No alerts on roster.</div>
                  ) : (
                    notifications.map(n => (
                      <div key={n.id} className={`p-3 text-left hover:bg-white/5 ${!n.read ? 'bg-indigo-500/5' : ''}`}>
                        <div className="flex items-center gap-1.5">
                          <span className={`h-1.5 w-1.5 rounded-full ${
                            n.type === 'success' ? 'bg-emerald-400' :
                            n.type === 'warning' ? 'bg-amber-400' :
                            n.type === 'danger' ? 'bg-rose-400' : 'bg-indigo-400'
                          }`}></span>
                          <span className="text-[11px] font-bold text-white leading-tight">{n.title}</span>
                        </div>
                        <p className="text-[10px] text-slate-300 mt-1">{n.message}</p>
                        <span className="text-[8px] font-mono text-slate-500 mt-1 block">
                          {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    ))
                  )}
                </div>
                <div className="p-2 border-t border-white/10 bg-white/3 text-center">
                  <button onClick={() => { setActiveTab(user.role === Role.user ? "user-notifs" : "announcements"); setShowNotifMenu(false); }} className="text-[10px] font-bold text-slate-200 hover:underline cursor-pointer">
                    View announcement bulletins
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Member Descriptor Details */}
          <div className="flex items-center gap-2.5 pl-4 border-l border-white/10">
            {user.avatarUrl ? (
              <img 
                src={user.avatarUrl} 
                alt={user.name} 
                referrerPolicy="no-referrer"
                className="h-8 w-8 rounded-full border border-white/10 object-cover"
              />
            ) : (
              <div className="h-8 w-8 rounded-full bg-white/10 flex items-center justify-center font-bold text-xs text-slate-200 border border-white/10">
                {user.name.substring(0, 2).toUpperCase()}
              </div>
            )}
            <div className="hidden sm:flex flex-col text-left">
              <span className="text-xs font-bold text-white leading-tight">{user.name}</span>
              <span className="text-[9px] font-mono text-slate-400 leading-none">{user.membershipId}</span>
            </div>
            
            {/* Logout button */}
            <button 
              onClick={onLogout}
              className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-white/5 rounded-md transition-all ml-1 cursor-pointer"
              title="Sign Out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Navigation Sidebar (Desktop) */}
        <aside className="hidden md:flex flex-col w-52 shrink-0 border-r border-white/10 bg-white/3 backdrop-blur-2xl p-4 justify-between h-[calc(100vh-64px)] sticky top-16">
          <div className="space-y-6">
            {Object.keys(categoriesObj).map(categoryName => (
              <div key={categoryName}>
                <span className="text-[10px] font-mono font-semibold tracking-wider text-indigo-300 uppercase block mb-2">{categoryName}</span>
                <nav className="space-y-1">
                  {categoriesObj[categoryName].map(item => (
                    <button
                      key={item.id}
                      onClick={() => setActiveTab(item.id)}
                      className={`w-full flex items-center justify-between text-left text-xs font-semibold px-3 py-2 rounded-lg transition-all cursor-pointer ${
                        activeTab === item.id
                          ? "bg-indigo-600 text-white shadow-md shadow-indigo-500/20 border border-indigo-500/30"
                          : "text-slate-300 hover:bg-white/5 hover:text-white"
                      }`}
                    >
                      <span>{item.label}</span>
                    </button>
                  ))}
                </nav>
              </div>
            ))}
          </div>

          <div className="border-t border-white/10 pt-4 flex gap-1 items-center justify-center text-[10px] text-slate-500 font-mono">
            <ShieldCheck className="h-3 w-3 text-emerald-400" /> Secure JWT Session
          </div>
        </aside>

        {/* Mobile menu panel */}
        {isMobileMenuOpen && (
          <div className="fixed inset-0 top-16 bg-slate-950/80 backdrop-blur-md z-30 md:hidden" onClick={() => setIsMobileMenuOpen(false)}>
            <div className="absolute top-0 left-0 w-64 bg-slate-900 border-r border-white/10 h-full p-4 flex flex-col justify-between" onClick={e => e.stopPropagation()}>
              <div className="space-y-6">
                {Object.keys(categoriesObj).map(categoryName => (
                  <div key={categoryName}>
                    <span className="text-[10px] font-mono font-semibold tracking-wider text-indigo-300 uppercase block mb-2">{categoryName}</span>
                    <nav className="space-y-1">
                      {categoriesObj[categoryName].map(item => (
                        <button
                          key={item.id}
                          onClick={() => {
                            setActiveTab(item.id);
                            setIsMobileMenuOpen(false);
                          }}
                          className={`w-full text-left text-xs font-semibold px-3 py-2 rounded-lg transition-all cursor-pointer ${
                            activeTab === item.id
                              ? "bg-indigo-600 text-white shadow-md"
                              : "text-slate-300 hover:bg-white/5 hover:text-white"
                          }`}
                        >
                          {item.label}
                        </button>
                      ))}
                    </nav>
                  </div>
                ))}
              </div>
              <div className="border-t border-white/10 pt-4 text-center">
                <button 
                  onClick={onLogout}
                  className="w-full flex items-center justify-center gap-2 text-xs font-semibold text-rose-400 border border-rose-500/20 p-2.5 rounded-lg hover:bg-rose-500/10 cursor-pointer"
                >
                  <LogOut className="h-4 w-4" /> Sign Out
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Dynamic content viewport */}
        <main className="flex-1 overflow-y-auto p-6 md:p-8 bg-transparent">
          {children}
        </main>
      </div>
    </div>
  );
}
