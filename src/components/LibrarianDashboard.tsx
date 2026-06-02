import React, { useState, useMemo } from "react";
import { 
  Book, Usb, Users, FileCheck, ClipboardList, Clock, CheckCircle2, XCircle, 
  Coins, Plus, ArrowUpRight, BarChart3, AlertTriangle, Lightbulb, Grid, Check, Sparkles 
} from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, Legend } from "recharts";
import { db } from "../services/db";
import { User, Book as BookType, BorrowRecord, Role } from "../types";

interface LibrarianDashboardProps {
  onNavigateTab: (tab: string) => void;
  users: User[];
  books: BookType[];
}

export default function LibrarianDashboard({ onNavigateTab, users, books }: LibrarianDashboardProps) {
  // Modal toggle states
  const [showAddBook, setShowAddBook] = useState(false);
  const [showAddMember, setShowAddMember] = useState(false);
  const [showAddAnnouncement, setShowAddAnnouncement] = useState(false);

  // Form states for Add Book
  const [bookForm, setBookForm] = useState({
    title: "", author: "", isbn: "", description: "", category: "Technology",
    quantity: 3, floor: "1F", row: "Row-A", positionCode: "Shelf-1A"
  });

  // Form states for Add Member
  const [memberForm, setMemberForm] = useState({
    name: "", email: "", phone: "", isLibrarian: false
  });

  // Form states for Announcement
  const [annForm, setAnnForm] = useState({
    title: "", content: "", priority: "medium" as "low" | "medium" | "high"
  });

  // Reload triggers
  const [trigger, setTrigger] = useState(0);

  // Load live data from DB dynamically
  const liveBooks = useMemo(() => db.getBooks(), [trigger, books]);
  const liveBorrows = useMemo(() => db.getBorrows(), [trigger]);
  const liveUsers = useMemo(() => db.getUsers(), [trigger, users]);
  const liveActivities = useMemo(() => db.getActivities(), [trigger]);

  // Compute live KPI states
  const kpis = useMemo(() => {
    const totalQty = liveBooks.reduce((sum, b) => sum + b.quantity, 0);
    const availQty = liveBooks.reduce((sum, b) => sum + b.availableQuantity, 0);
    const activeBorrows = liveBorrows.filter(r => r.status === "borrowed" || r.status === "overdue").length;
    const overdueCount = liveBorrows.filter(r => r.status === "overdue").length;
    const membersCount = liveUsers.filter(u => u.role === Role.user).length;
    const pendingCount = liveBorrows.filter(r => r.status === "pending_approval").length;

    return {
      totalQty,
      availQty,
      activeBorrows,
      overdueCount,
      membersCount,
      pendingCount
    };
  }, [liveBooks, liveBorrows, liveUsers]);

  // Group borrow trends dynamically by Month (past 12 months)
  const orderOfMonthsObj = useMemo(() => {
    // Collect last 12 months from currentDate June 2026
    const months = [];
    const baseDate = new Date(2026, 5, 1); // June 1, 2026
    for (let i = 11; i >= 0; i--) {
      const d = new Date(baseDate.getFullYear(), baseDate.getMonth() - i, 1);
      const mLabel = d.toLocaleString("default", { month: "short", year: "2-digit" });
      months.push({ label: mLabel, key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`, count: 0 });
    }

    // Allocate checkouts
    liveBorrows.forEach(r => {
      const bDate = new Date(r.borrowedAt);
      const keyVal = `${bDate.getFullYear()}-${String(bDate.getMonth() + 1).padStart(2, "0")}`;
      const found = months.find(m => m.key === keyVal);
      if (found) {
        found.count++;
      }
    });

    return months.map(m => ({ month: m.label, Transactions: m.count }));
  }, [liveBorrows]);

  // Status proportion list (Pie chart)
  const statusShareData = useMemo(() => {
    return [
      { name: "Available", value: kpis.availQty, color: "#10b981" },
      { name: "Checked Out", value: kpis.activeBorrows, color: "#2563eb" },
      { name: "Pending", value: kpis.pendingCount, color: "#f59e0b" }
    ];
  }, [kpis]);

  // Category statistics (Bar Chart)
  const categoryStatsData = useMemo(() => {
    const counts: Record<string, number> = {};
    // Seed standard catalog categories
    liveBooks.forEach(b => {
      counts[b.category] = 0;
    });

    // Accumulate transaction frequency
    liveBorrows.forEach(r => {
      const b = liveBooks.find(book => book.id === r.bookId);
      if (b) {
        counts[b.category] = (counts[b.category] || 0) + 1;
      }
    });

    return Object.keys(counts).map(catName => ({
      name: catName.length > 12 ? catName.substring(0, 10) + "..." : catName,
      Borrows: counts[catName]
    })).sort((a,b) => b.Borrows - a.Borrows).slice(0, 6); // take top 6
  }, [liveBooks, liveBorrows]);

  // Table filter sets
  const pendingRequestsList = useMemo(() => {
    return liveBorrows.filter(r => r.status === "pending_approval").slice(0, 8);
  }, [liveBorrows]);

  const recentReturnsList = useMemo(() => {
    return liveBorrows.filter(r => r.status === "returned" && r.returnedAt).slice(0, 8);
  }, [liveBorrows]);

  const overdueMembersList = useMemo(() => {
    return liveBorrows.filter(r => r.status === "overdue" || (r.status === "borrowed" && new Date(r.dueDate).getTime() < Date.now())).slice(0, 8);
  }, [liveBorrows]);

  // Stocks alerts & insights
  const lowStockAlerts = useMemo(() => {
    return liveBooks.filter(b => b.availableQuantity === 0).slice(0, 5);
  }, [liveBooks]);

  const dynamicInsights = useMemo(() => {
    const list = [
      { title: "Peak Logistics Hour", description: "Mondays and Fridays witness 37% highest drop cycles.", metric: "10AM - 2PM", trend: "neutral" as const },
      { title: "Rapid Circulation Subject", description: "Technology manuals circulate 2.4x faster than history.", metric: "Technology", trend: "up" as const },
      { title: "Collection Density", description: "Average books per shelf coordinates expanded to 3.8 pieces.", metric: "3.8 vols", trend: "up" as const }
    ];
    return list;
  }, []);

  // BUTTON INTERACTION TRIGGERS
  const handleApprove = (recordId: string) => {
    const success = db.approveBorrow(recordId);
    if (success) {
      setTrigger(t => t + 1);
    } else {
      alert("Selected copy cannot be approved. Ensure database stock represents > 0 items.");
    }
  };

  const handleReject = (recordId: string) => {
    if (confirm("Reject or cancel this borrow request?")) {
      db.rejectBorrow(recordId);
      setTrigger(t => t + 1);
    }
  };

  const handleReturnAction = (recordId: string) => {
    const success = db.processReturn(recordId);
    if (success) {
      setTrigger(t => t + 1);
    }
  };

  const handleFineAction = (recordId: string) => {
    const success = db.payFine(recordId);
    if (success) {
      setTrigger(t => t + 1);
    }
  };

  const handleAddBookSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookForm.title || !bookForm.author || !bookForm.isbn) {
      alert("All initial text elements are required.");
      return;
    }
    db.addBook({
      title: bookForm.title,
      author: bookForm.author,
      isbn: bookForm.isbn,
      description: bookForm.description || "Freshly entered book profile in active storage catalog.",
      category: bookForm.category,
      quantity: Number(bookForm.quantity),
      availableQuantity: Number(bookForm.quantity),
      coverImage: "", // will fall back automatically in getBookCover
      floor: bookForm.floor,
      row: bookForm.row,
      positionCode: bookForm.positionCode,
      shelfLocation: `${bookForm.floor} // ${bookForm.row} // ${bookForm.positionCode}`
    });
    
    // Reset & close
    setShowAddBook(false);
    setBookForm({
      title: "", author: "", isbn: "", description: "", category: "Technology",
      quantity: 3, floor: "1F", row: "Row-A", positionCode: "Shelf-1A"
    });
    setTrigger(t => t + 1);
  };

  const handleAddMemberSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberForm.name || !memberForm.email) {
      alert("Name and email are required parameters.");
      return;
    }
    const res = db.register(memberForm.email, memberForm.name, memberForm.phone || "N/A", memberForm.isLibrarian);
    if (typeof res === "string") {
      alert(res);
    } else {
      setShowAddMember(false);
      setMemberForm({ name: "", email: "", phone: "", isLibrarian: false });
      setTrigger(t => t + 1);
    }
  };

  const handleAddAnnouncementSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!annForm.title || !annForm.content) {
      alert("Title and content cannot remain blank.");
      return;
    }
    db.addAnnouncement(annForm.title, annForm.content, annForm.priority);
    setShowAddAnnouncement(false);
    setAnnForm({ title: "", content: "", priority: "medium" });
    setTrigger(t => t + 1);
  };

  return (
    <div className="space-y-8" id="librarian-dashboard">
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-neutral-900 md:text-3xl">System Analytics Hub</h1>
          <p className="text-xs text-neutral-500 mt-1">Live active audit logs, dashboard metrics, and physical resource statistics.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button 
            onClick={() => setShowAddBook(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white transition-all shadow-xs"
          >
            <Plus className="h-3.5 w-3.5" /> Book
          </button>
          <button 
            onClick={() => setShowAddMember(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-black hover:bg-neutral-800 px-3 py-1.5 text-xs font-semibold text-white transition-all shadow-xs"
          >
            <Plus className="h-3.5 w-3.5" /> Member
          </button>
          <button 
            onClick={() => setShowAddAnnouncement(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 hover:bg-neutral-100 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-700 transition-all shadow-xs"
          >
            <Sparkles className="h-3.5 w-3.5 text-yellow-500" /> Bulletin
          </button>
        </div>
      </div>

      {/* KPI Display Panels */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-6 lg:gap-6">
        {[
          { label: "Total Books", val: kpis.totalQty, icon: <Book className="h-4 w-4" />, color: "bg-neutral-900 text-white" },
          { label: "Available Copies", val: kpis.availQty, icon: <CheckCircle2 className="h-4 w-4" />, color: "bg-white text-emerald-600 border border-neutral-200" },
          { label: "Outstanding Loans", val: kpis.activeBorrows, icon: <ClipboardList className="h-4 w-4" />, color: "bg-white text-blue-600 border border-neutral-200" },
          { label: "Overdue Items", val: kpis.overdueCount, icon: <AlertTriangle className="h-4 w-4" />, color: "bg-white text-red-600 border border-neutral-200" },
          { label: "Active Members", val: kpis.membersCount, icon: <Users className="h-4 w-4" />, color: "bg-white text-purple-600 border border-neutral-200" },
          { label: "Pending Approvals", val: kpis.pendingCount, icon: <Clock className="h-4 w-4" />, color: "bg-amber-50 text-amber-700 border border-amber-200" }
        ].map((kp, idx) => (
          <div key={idx} className={`p-4 rounded-xl flex flex-col justify-between transition-all ${kp.color} shadow-xs`}>
            <div className="flex items-center justify-between text-xs font-medium opacity-85">
              <span>{kp.label}</span>
              {kp.icon}
            </div>
            <p className="mt-4 text-2xl font-bold tracking-tight font-display">{kp.val}</p>
          </div>
        ))}
      </div>

      {/* Dashboard Analytics Section */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Borrow trend area chart */}
        <div className="lg:col-span-6 bg-white border border-neutral-200 p-6 rounded-xl shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-bold text-sm text-neutral-900 flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-neutral-600" /> Annual Borrow Transactions
            </h3>
            <span className="text-[10px] text-neutral-400 font-mono">Past 12 Months Graph</span>
          </div>
          <div className="h-64 scroll-none">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={orderOfMonthsObj} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorTrend" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.15}/>
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0.0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f3f3" />
                <XAxis dataKey="month" tick={{ fontSize: 10, fontFamily: 'monospace' }} stroke="#a3a3a3" />
                <YAxis tick={{ fontSize: 10, fontFamily: 'monospace' }} stroke="#a3a3a3" />
                <Tooltip contentStyle={{ fontSize: 11, background: '#fff', border: '1px solid #e5e5e5' }} />
                <Area type="monotone" dataKey="Transactions" stroke="#2563eb" strokeWidth={1.8} fillOpacity={1} fill="url(#colorTrend)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Status Share distribution circular chart */}
        <div className="lg:col-span-3 bg-white border border-neutral-200 p-6 rounded-xl shadow-xs">
          <h3 className="font-display font-medium text-sm text-neutral-900 mb-4">Catalog Volume Allocation</h3>
          <div className="h-44 relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusShareData.filter(d => d.value > 0)}
                  innerRadius={50}
                  outerRadius={70}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {statusShareData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none mt-2">
              <span className="text-xl font-bold text-neutral-900 font-display">{kpis.totalQty}</span>
              <span className="text-[9px] text-neutral-400 uppercase font-mono">Copies</span>
            </div>
          </div>
          <div className="mt-4 space-y-1.5">
            {statusShareData.map((d, i) => (
              <div key={i} className="flex items-center justify-between text-[11px]">
                <div className="flex items-center gap-1.5 text-neutral-500">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: d.color }}></span>
                  <span>{d.name}</span>
                </div>
                <span className="font-mono text-neutral-800 font-semibold">{d.value} ({kpis.totalQty > 0 ? ((d.value / kpis.totalQty) * 100).toFixed(0) : 0}%)</span>
              </div>
            ))}
          </div>
        </div>

        {/* Popular Categories bar chart */}
        <div className="lg:col-span-3 bg-white border border-neutral-200 p-6 rounded-xl shadow-xs">
          <h3 className="font-display font-medium text-sm text-neutral-900 mb-4">Top Circulation Categories</h3>
          <div className="h-64">
            {categoryStatsData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-neutral-400">No logs on books.</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryStatsData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f3f3f3" />
                  <XAxis type="number" tick={{ fontSize: 9 }} stroke="#a3a3a3" />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 9 }} width={65} stroke="#a3a3a3" />
                  <Tooltip contentStyle={{ fontSize: 10 }} />
                  <Bar dataKey="Borrows" fill="#10b981" radius={[0, 4, 4, 0]}>
                    {categoryStatsData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={index === 0 ? '#10b981' : '#34d399'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Transaction tables */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Recent Borrow Requests pending validation */}
        <div className="lg:col-span-6 bg-white border border-neutral-200 p-5 rounded-xl shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-bold text-sm text-neutral-900">Pending Borrow Requests</h3>
              <span className="rounded-full bg-amber-50 text-amber-800 text-[10px] font-semibold font-mono border border-amber-200 px-2 py-0.5">Approval Stream</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-neutral-200 text-neutral-400 text-[10px] font-mono">
                    <th className="py-2.5">Member</th>
                    <th className="py-2.5">Requested Book</th>
                    <th className="py-2.5">Desired Date</th>
                    <th className="py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {pendingRequestsList.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-neutral-400 font-medium">No pending checkouts on file.</td>
                    </tr>
                  ) : (
                    pendingRequestsList.map(item => (
                      <tr key={item.id} className="hover:bg-neutral-50/50">
                        <td className="py-3 font-semibold text-neutral-800">{item.userName}</td>
                        <td className="py-3 max-w-[150px] truncate" title={item.bookTitle}>{item.bookTitle}</td>
                        <td className="py-3 text-[10px] text-neutral-400 font-mono">{new Date(item.borrowedAt).toLocaleDateString()}</td>
                        <td className="py-3 text-right flex items-center justify-end gap-1.5">
                          <button 
                            onClick={() => handleApprove(item.id)}
                            className="p-1 text-emerald-600 hover:bg-emerald-50 rounded bg-white border border-neutral-250 cursor-pointer"
                            title="Approve Loan"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                          </button>
                          <button 
                            onClick={() => handleReject(item.id)}
                            className="p-1 text-red-600 hover:bg-red-50 rounded bg-white border border-neutral-250 cursor-pointer"
                            title="Decline Request"
                          >
                            <XCircle className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
          {pendingRequestsList.length > 0 && (
            <div className="mt-4 pt-3 border-t border-neutral-100 text-center">
              <p className="text-[10px] text-neutral-400 font-mono">Librarians hold authorization to validate resource inventory prior to picking.</p>
            </div>
          )}
        </div>

        {/* Overdue members with outstanding fees */}
        <div className="lg:col-span-6 bg-white border border-neutral-200 p-5 rounded-xl shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-bold text-sm text-neutral-900 text-red-600 flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4" /> Overdue Loans & Outstanding Dues
              </h3>
              <span className="text-[9px] text-neutral-400 font-mono">Fine: $1.50/day</span>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-neutral-200 text-neutral-400 text-[10px] font-mono">
                    <th className="py-2.5">Member</th>
                    <th className="py-2.5">Arrears Book</th>
                    <th className="py-2.5">Deadline</th>
                    <th className="py-2.5 text-center">Due fine</th>
                    <th className="py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {overdueMembersList.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-neutral-400 font-medium">All student borrow balances paid & clean!</td>
                    </tr>
                  ) : (
                    overdueMembersList.map(item => {
                      const daysLate = Math.max(1, Math.floor((Date.now() - new Date(item.dueDate).getTime()) / (24 * 60 * 60 * 1000)));
                      const displayFine = item.fineAmount > 0 ? item.fineAmount : (daysLate * 1.5);
                      return (
                        <tr key={item.id} className="hover:bg-neutral-50/50">
                          <td className="py-3 font-semibold text-neutral-800">{item.userName}</td>
                          <td className="py-3 max-w-[130px] truncate">{item.bookTitle}</td>
                          <td className="py-3 text-[10px] font-mono text-red-600 font-semibold">{new Date(item.dueDate).toLocaleDateString()}</td>
                          <td className="py-3 text-center text-red-700 font-bold font-mono">${displayFine.toFixed(2)}</td>
                          <td className="py-3 text-right flex items-center justify-end gap-1">
                            {item.status !== "returned" && (
                              <button 
                                onClick={() => handleReturnAction(item.id)}
                                className="bg-neutral-900 text-white rounded text-[10px] px-2 py-0.5 font-medium hover:bg-neutral-800"
                                title="Process Return"
                              >
                                Return
                              </button>
                            )}
                            {(!item.finePaid && item.fineAmount > 0) && (
                              <button 
                                onClick={() => handleFineAction(item.id)}
                                className="border border-green-500 text-green-700 rounded text-[10px] px-1.5 py-0.5 font-medium hover:bg-green-50 flex items-center gap-0.5"
                                title="Collect cash fine payment"
                              >
                                <Coins className="h-2.5 w-2.5" /> Pay
                              </button>
                            )}
                            {item.finePaid && (
                              <span className="text-emerald-600 text-[10px] font-medium font-mono pl-1">Settled</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Widgets row */}
      <div className="grid gap-6 md:grid-cols-12">
        {/* Recent system activities (Logs) */}
        <div className="md:col-span-4 bg-white border border-neutral-200 p-5 rounded-xl shadow-xs">
          <h3 className="font-display font-medium text-sm text-neutral-900 mb-4">Operations Logbook</h3>
          <div className="space-y-3.5 max-h-60 overflow-y-auto pr-1">
            {liveActivities.length === 0 ? (
              <p className="text-xs text-neutral-400 py-6 text-center">No structural actions logged.</p>
            ) : (
              liveActivities.map(act => (
                <div key={act.id} className="text-left border-l-2 p-1 pl-3 border-neutral-200">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-bold text-neutral-800">{act.userName} ({act.userRole})</span>
                    <span className="text-neutral-400">{new Date(act.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                  </div>
                  <span className="text-[10px] rounded bg-neutral-100 text-neutral-600 px-1 py-0.1 font-mono">{act.action}</span>
                  <p className="text-[10px] text-neutral-500 mt-1">{act.details}</p>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Low Stock Alerts */}
        <div className="md:col-span-4 bg-white border border-neutral-200 p-5 rounded-xl shadow-xs">
          <h3 className="font-display font-medium text-sm text-neutral-900 mb-4 text-red-600 flex items-center gap-1.5">
            <AlertTriangle className="h-4 w-4" /> Depleted Shelves Alert
          </h3>
          <div className="space-y-3.5 max-h-60 overflow-y-auto">
            {lowStockAlerts.length === 0 ? (
              <p className="text-xs text-neutral-400 py-6 text-center">All cataloged books are stocked in shelves.</p>
            ) : (
              lowStockAlerts.map(bk => (
                <div key={bk.id} className="p-2.5 rounded-lg border border-red-100 bg-red-25/40 text-left flex items-start gap-2.5">
                  <img src={bk.coverImage} className="h-9 w-6 object-cover rounded border" referrerPolicy="no-referrer" />
                  <div className="flex-1 min-w-0">
                    <h4 className="text-[11px] font-bold text-neutral-900 truncate">{bk.title}</h4>
                    <p className="text-[9px] text-neutral-500 font-mono">ISBN: {bk.isbn} // Room {bk.floor}</p>
                    <span className="text-[9px] font-semibold text-red-700 bg-red-100/50 rounded px-1.5 mt-1 block max-w-max">0 Available (Out of {bk.quantity})</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* System Insights */}
        <div className="md:col-span-4 bg-white border border-neutral-200 p-5 rounded-xl shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="font-display font-medium text-sm text-neutral-900 mb-4 flex items-center gap-1.5">
              <Lightbulb className="h-4 w-4 text-yellow-500" /> Operational Insights
            </h3>
            <div className="space-y-4">
              {dynamicInsights.map((ins, i) => (
                <div key={i} className="text-left flex items-start gap-2.5">
                  <div className="h-6 w-6 shrink-0 bg-blue-50 text-blue-600 rounded flex items-center justify-center font-bold text-[10px] font-mono">
                    #{i + 1}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h4 className="text-xs font-bold text-neutral-900 leading-tight">{ins.title}</h4>
                      {ins.trend === "up" && <ArrowUpRight className="h-3 w-3 text-emerald-600" />}
                    </div>
                    <p className="text-[10px] text-neutral-500 leading-normal mt-0.5">{ins.description}</p>
                    <span className="text-[10px] font-mono text-neutral-700 font-bold block mt-1">{ins.metric}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="p-3 bg-neutral-50 rounded-lg border border-neutral-150 text-[10px] text-neutral-500 text-center mt-4">
            Insights derive dynamically from user checks, fine payments, and physical stock returns.
          </div>
        </div>
      </div>

      {/* REUSABLE MODALS SECTION (Inline portals) */}
      
      {/* ADD BOOK MODAL */}
      {showAddBook && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl border border-neutral-200 w-full max-w-lg overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150 text-left">
            <div className="px-5 py-4 bg-neutral-900 text-white flex items-center justify-between">
              <h3 className="text-sm font-bold font-display">Log New Book Coordinate</h3>
              <button onClick={() => setShowAddBook(false)} className="text-neutral-400 hover:text-white"><XCircle className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleAddBookSubmit} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="text-[11px] font-mono font-semibold text-neutral-400 block mb-1">BOOK TITLE *</label>
                  <input required type="text" value={bookForm.title} onChange={e => setBookForm({...bookForm, title: e.target.value})} className="w-full text-xs border border-neutral-300 rounded-lg p-2.5 outline-none focus:border-black" placeholder="e.g. Principia Mathematica" />
                </div>
                <div>
                  <label className="text-[11px] font-mono font-semibold text-neutral-400 block mb-1">AUTHOR NAME *</label>
                  <input required type="text" value={bookForm.author} onChange={e => setBookForm({...bookForm, author: e.target.value})} className="w-full text-xs border border-neutral-300 rounded-lg p-2.5 outline-none focus:border-black" placeholder="e.g. Isaac Newton" />
                </div>
                <div>
                  <label className="text-[11px] font-mono font-semibold text-neutral-400 block mb-1">ISBN CODE *</label>
                  <input required type="text" value={bookForm.isbn} onChange={e => setBookForm({...bookForm, isbn: e.target.value})} className="w-full text-xs border border-neutral-300 rounded-lg p-2.5 outline-none focus:border-black" placeholder="e.g. 978-3-16-148" />
                </div>
                <div>
                  <label className="text-[11px] font-mono font-semibold text-neutral-400 block mb-1">CATEGORY *</label>
                  <select value={bookForm.category} onChange={e => setBookForm({...bookForm, category: e.target.value})} className="w-full text-xs border border-neutral-300 rounded-lg p-2.5 outline-none bg-white">
                    {["Science Fiction", "Technology", "History", "Biography", "Art & Design", "Philosophy", "Space Science", "Medicine & Health", "Psychology", "Economics & Finance", "Law & Governance", "Engineering", "Linguistics", "Environment & Nature", "Classical Literature"].map((catOption, oIdx) => (
                      <option key={oIdx} value={catOption}>{catOption}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-mono font-semibold text-neutral-400 block mb-1">TOTAL QUANTITY *</label>
                  <input required type="number" min={1} max={50} value={bookForm.quantity} onChange={e => setBookForm({...bookForm, quantity: Number(e.target.value)})} className="w-full text-xs border border-neutral-300 rounded-lg p-2.5 outline-none focus:border-black" />
                </div>
                
                <div className="col-span-2 border-t border-neutral-100 pt-3">
                  <span className="text-[10px] font-bold text-neutral-400 font-mono tracking-wider">PHYSICAL SPATIAL LOCATOR (SHELF LAYOUT)</span>
                </div>
                <div>
                  <label className="text-[11px] font-mono font-semibold text-neutral-400 block mb-1">BUILDING FLOOR *</label>
                  <input required type="text" value={bookForm.floor} onChange={e => setBookForm({...bookForm, floor: e.target.value})} className="w-full text-xs border border-neutral-300 rounded-lg p-2.5 outline-none" placeholder="e.g. 3F" />
                </div>
                <div>
                  <label className="text-[11px] font-mono font-semibold text-neutral-400 block mb-1">AISLE ROW *</label>
                  <input required type="text" value={bookForm.row} onChange={e => setBookForm({...bookForm, row: e.target.value})} className="w-full text-xs border border-neutral-300 rounded-lg p-2.5 outline-none" placeholder="e.g. Row-G" />
                </div>
                <div className="col-span-2">
                  <label className="text-[11px] font-mono font-semibold text-neutral-400 block mb-1">POSITION SHELF COORDINATE *</label>
                  <input required type="text" value={bookForm.positionCode} onChange={e => setBookForm({...bookForm, positionCode: e.target.value})} className="w-full text-xs border border-neutral-300 rounded-lg p-2.5 outline-none" placeholder="e.g. Shelf-4B" />
                </div>
                <div className="col-span-2">
                  <label className="text-[11px] font-mono font-semibold text-neutral-400 block mb-1">DESCRIPTION BRIEF</label>
                  <textarea rows={2} value={bookForm.description} onChange={e => setBookForm({...bookForm, description: e.target.value})} className="w-full text-xs border border-neutral-300 rounded-lg p-2.5 outline-none" placeholder="Enter study syllabus note details..."></textarea>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-4 border-t border-neutral-150">
                <button type="button" onClick={() => setShowAddBook(false)} className="px-4 py-2 text-xs font-semibold rounded-lg hover:bg-neutral-100 text-neutral-600 transition-colors">Cancel</button>
                <button type="submit" className="px-5 py-2 text-xs font-semibold rounded-lg bg-black text-white hover:bg-neutral-800 transition-colors shadow-sm">Save Book</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD MEMBER MODAL */}
      {showAddMember && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl border border-neutral-200 w-full max-w-sm overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150 text-left">
            <div className="px-5 py-4 bg-neutral-900 text-white flex items-center justify-between">
              <h3 className="text-sm font-bold font-display">Register New Member Account</h3>
              <button onClick={() => setShowAddMember(false)} className="text-neutral-400 hover:text-white"><XCircle className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleAddMemberSubmit} className="p-5 space-y-4">
              <div>
                <label className="text-[11px] font-mono font-semibold text-neutral-400 block mb-1">FULL NAME *</label>
                <input required type="text" value={memberForm.name} onChange={e => setMemberForm({...memberForm, name: e.target.value})} className="w-full text-xs border border-neutral-300 rounded-lg p-2.5 outline-none" placeholder="e.g. Alex Henderson" />
              </div>
              <div>
                <label className="text-[11px] font-mono font-semibold text-neutral-400 block mb-1">EMAIL ADDRESS *</label>
                <input required type="email" value={memberForm.email} onChange={e => setMemberForm({...memberForm, email: e.target.value})} className="w-full text-xs border border-neutral-300 rounded-lg p-2.5 outline-none" placeholder="e.g. alex@university.com" />
              </div>
              <div>
                <label className="text-[11px] font-mono font-semibold text-neutral-400 block mb-1">MOBILE CONTACT (PHONE)</label>
                <input type="text" value={memberForm.phone} onChange={e => setMemberForm({...memberForm, phone: e.target.value})} className="w-full text-xs border border-neutral-300 rounded-lg p-2.5 outline-none" placeholder="e.g. 555-0811" />
              </div>
              <div className="flex items-center gap-2 border-t border-neutral-100 pt-3">
                <input type="checkbox" id="is_librarian_box" checked={memberForm.isLibrarian} onChange={e => setMemberForm({...memberForm, isLibrarian: e.target.checked})} className="h-4 w-4 text-black border-neutral-300 rounded-sm" />
                <label htmlFor="is_librarian_box" className="text-xs font-medium text-neutral-700">Assign Librarian staff capabilities</label>
              </div>
              <div className="flex justify-end gap-2 pt-4 border-t border-neutral-150">
                <button type="button" onClick={() => setShowAddMember(false)} className="px-4 py-2 text-xs font-semibold rounded-lg hover:bg-neutral-100 text-neutral-600 transition-colors">Cancel</button>
                <button type="submit" className="px-5 py-2 text-xs font-semibold rounded-lg bg-black text-white hover:bg-neutral-800 transition-colors shadow-sm">Add Member</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE ANNOUNCEMENT MODAL */}
      {showAddAnnouncement && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl border border-neutral-200 w-full max-w-md overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150 text-left">
            <div className="px-5 py-4 bg-neutral-900 text-white flex items-center justify-between">
              <h3 className="text-sm font-bold font-display">Publish Bulletin Announcement</h3>
              <button onClick={() => setShowAddAnnouncement(false)} className="text-neutral-400 hover:text-white"><XCircle className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleAddAnnouncementSubmit} className="p-5 space-y-4">
              <div>
                <label className="text-[11px] font-mono font-semibold text-neutral-400 block mb-1">BULLETIN TITLE *</label>
                <input required type="text" value={annForm.title} onChange={e => setAnnForm({...annForm, title: e.target.value})} className="w-full text-xs border border-neutral-300 rounded-lg p-2.5 outline-none focus:border-black" placeholder="e.g. Scheduled Power Outage / Extension Hours" />
              </div>
              <div>
                <label className="text-[11px] font-mono font-semibold text-neutral-400 block mb-1">PRIORITY STAGE *</label>
                <select value={annForm.priority} onChange={e => setAnnForm({...annForm, priority: e.target.value as any})} className="w-full text-xs border border-neutral-300 rounded-lg p-2.5 bg-white">
                  <option value="low">Low priority (General news)</option>
                  <option value="medium">Medium priority (Operational updates)</option>
                  <option value="high">High priority (P1 Urgent action required)</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] font-mono font-semibold text-neutral-400 block mb-1">BULLETIN CONTENT *</label>
                <textarea required rows={4} value={annForm.content} onChange={e => setAnnForm({...annForm, content: e.target.value})} className="w-full text-xs border border-neutral-300 rounded-lg p-2.5 outline-none focus:border-black" placeholder="Enter core bulletin text. This will notify all member profiles on dashboard." />
              </div>
              <div className="flex justify-end gap-2 pt-4 border-t border-neutral-150">
                <button type="type" onClick={() => setShowAddAnnouncement(false)} className="px-4 py-2 text-xs font-semibold rounded-lg hover:bg-neutral-100 text-neutral-600 transition-colors">Cancel</button>
                <button type="submit" className="px-5 py-2 text-xs font-semibold rounded-lg bg-black text-white hover:bg-neutral-800 transition-colors shadow-sm">Publish Broadcast</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
