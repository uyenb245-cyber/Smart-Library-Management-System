import { useState, useMemo } from "react";
import { 
  Coins, Search, Filter, Calendar, TrendingUp, DollarSign, ArrowUpDown, ChevronLeft, 
  ChevronRight, CheckCircle2, AlertTriangle, Eye, User, BookOpen, Clock, X, Info, HelpCircle
} from "lucide-react";
import { db } from "../services/db";
import { BorrowRecord, Role } from "../types";

export default function FineManagement() {
  const [trigger, setTrigger] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "paid" | "unpaid">("all");
  const [dateFilter, setDateFilter] = useState<"all" | "7d" | "30d" | "this_month">("all");
  
  // Sort State
  const [sortField, setSortField] = useState<"name" | "amount" | "date">("date");
  const [sortAsc, setSortAsc] = useState(false);
  
  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Modal State
  const [selectedFine, setSelectedFine] = useState<any | null>(null);

  // Raw Database Data
  const rawBorrows = useMemo(() => db.getBorrows(), [trigger]);
  const rawActivities = useMemo(() => db.getActivities(), [trigger]);

  // Derived Fines List
  const finesList = useMemo(() => {
    return rawBorrows
      .map(r => {
        const isOverdue = r.status === "overdue" || (r.status === "borrowed" && new Date(r.dueDate).getTime() < Date.now());
        let amount = r.fineAmount;
        if (isOverdue && amount === 0) {
          const daysLate = Math.max(1, Math.floor((Date.now() - new Date(r.dueDate).getTime()) / (24 * 60 * 60 * 1000)));
          amount = daysLate * 1.5;
        }

        if (amount <= 0) return null;

        // Custom fine reason based on overdue status
        const reason = r.status === "overdue" 
          ? "Unreturned copy overdue accumulation rate fee" 
          : "Late copy return drop penalty";

        return {
          id: r.id,
          userName: r.userName,
          userId: r.userId,
          bookId: r.bookId,
          bookTitle: r.bookTitle,
          amount,
          reason,
          paid: r.finePaid,
          status: r.finePaid ? "paid" : "unpaid",
          createdDate: r.returnedAt || r.dueDate,
          dueDate: r.dueDate,
          borrowedAt: r.borrowedAt,
          returnedAt: r.returnedAt,
          record: r
        };
      })
      .filter((f): f is NonNullable<typeof f> => f !== null);
  }, [rawBorrows]);

  // Compute Metrics
  const metrics = useMemo(() => {
    let totalAccumulated = 0;
    let unpaidTotal = 0;
    let paidTotal = 0;
    let totalRevenue = 0;

    let totalCount = finesList.length;
    let unpaidCount = 0;
    let paidCount = 0;

    finesList.forEach(f => {
      totalAccumulated += f.amount;
      if (f.paid) {
        paidTotal += f.amount;
        paidCount++;
        totalRevenue += f.amount; // revenue is the sum of paid fines
      } else {
        unpaidTotal += f.amount;
        unpaidCount++;
      }
    });

    return {
      totalSum: totalAccumulated,
      totalCount,
      unpaidSum: unpaidTotal,
      unpaidCount,
      paidSum: paidTotal,
      paidCount,
      revenue: totalRevenue
    };
  }, [finesList]);

  // Filter & Search Fines
  const filteredFines = useMemo(() => {
    return finesList.filter(f => {
      // Search filter
      const matchesSearch = f.userName.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            f.bookTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            f.id.toLowerCase().includes(searchQuery.toLowerCase());

      // Status filter
      const matchesStatus = statusFilter === "all" || f.status === statusFilter;

      // Date filter
      let matchesDate = true;
      if (dateFilter !== "all") {
        const fineDate = new Date(f.createdDate).getTime();
        const now = Date.now();
        if (dateFilter === "7d") {
          matchesDate = (now - fineDate) <= 7 * 24 * 60 * 60 * 1000;
        } else if (dateFilter === "30d") {
          matchesDate = (now - fineDate) <= 30 * 24 * 60 * 60 * 1000;
        } else if (dateFilter === "this_month") {
          const mCurrent = new Date().getMonth();
          const yCurrent = new Date().getFullYear();
          const fDateObj = new Date(f.createdDate);
          matchesDate = fDateObj.getMonth() === mCurrent && fDateObj.getFullYear() === yCurrent;
        }
      }

      return matchesSearch && matchesStatus && matchesDate;
    });
  }, [finesList, searchQuery, statusFilter, dateFilter]);

  // Sorted Fines
  const sortedFines = useMemo(() => {
    return [...filteredFines].sort((a, b) => {
      let comparison = 0;
      if (sortField === "name") {
        comparison = a.userName.localeCompare(b.userName);
      } else if (sortField === "amount") {
        comparison = a.amount - b.amount;
      } else if (sortField === "date") {
        comparison = new Date(a.createdDate).getTime() - new Date(b.createdDate).getTime();
      }
      return sortAsc ? comparison : -comparison;
    });
  }, [filteredFines, sortField, sortAsc]);

  // Pagination Helper
  const paginatedFines = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return sortedFines.slice(startIndex, startIndex + itemsPerPage);
  }, [sortedFines, currentPage]);

  const totalPages = Math.ceil(sortedFines.length / itemsPerPage) || 1;

  const handleSort = (field: "name" | "amount" | "date") => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
    setCurrentPage(1);
  };

  const handlePageChange = (direction: "prev" | "next") => {
    if (direction === "prev" && currentPage > 1) {
      setCurrentPage(c => c - 1);
    } else if (direction === "next" && currentPage < totalPages) {
      setCurrentPage(c => c + 1);
    }
  };

  // Perform physical fine pay collection action at Desk
  const handleCollectFineDirect = (borrowId: string, finalAmt: number) => {
    if (confirm(`Authorize cash or offline desk settlement of $${finalAmt.toFixed(2)} for this member?`)) {
      // Edit in DB
      const borrows = db.getBorrows();
      const idx = borrows.findIndex(r => r.id === borrowId);
      if (idx !== -1) {
        borrows[idx].fineAmount = finalAmt;
        borrows[idx].finePaid = true;
        db.saveBorrows(borrows);

        // Notify
        db.sendNotification(
          borrows[idx].userId,
          "Fine Cleared",
          `Desk payment accepted: $${finalAmt.toFixed(2)} penalty settled for "${borrows[idx].bookTitle}".`,
          "success"
        );

        // Activity log
        const cur = db.getCurrentUser();
        if (cur) {
          db.logActivity(
            cur.id,
            cur.name,
            cur.role,
            "Collect Fine",
            `Librarian processed cash collection of $${finalAmt.toFixed(2)} from ${borrows[idx].userName} (Ref: ${borrows[idx].id})`
          );
        }

        setTrigger(t => t + 1);
        if (selectedFine && selectedFine.id === borrowId) {
          setSelectedFine({ ...selectedFine, paid: true, status: "paid" });
        }
      }
    }
  };

  // Get Payment History associated with selected fine
  const finePaymentHistory = useMemo(() => {
    if (!selectedFine) return [];
    return rawActivities.filter(act => 
      (act.action === "Collect Fine" || act.action === "Settle Fine" || act.action === "Pay Fine") &&
      (act.details.includes(selectedFine.id) || act.details.toLowerCase().includes(selectedFine.userName.toLowerCase()))
    );
  }, [selectedFine, rawActivities]);

  return (
    <div className="space-y-6 text-left" id="fine-management-view">
      {/* Page Header */}
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-neutral-900 md:text-3xl">Fine Ledger & Collections</h1>
          <p className="text-xs text-neutral-500 mt-1">Audit overdue late return penalties, track billing compliance, and settle member cash accounts.</p>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid gap-4 grid-cols-2 md:grid-cols-4">
        {[
          { 
            label: "Total Registered Fines", 
            value: `$${metrics.totalSum.toFixed(2)}`, 
            sub: `${metrics.totalCount} total penalties`, 
            icon: <Coins className="h-5 w-5 text-indigo-500" />,
            bg: "bg-white border-neutral-200"
          },
          { 
            label: "Outstanding / Unpaid", 
            value: `$${metrics.unpaidSum.toFixed(2)}`, 
            sub: `${metrics.unpaidCount} unpaid dues`, 
            icon: <AlertTriangle className="h-5 w-5 text-amber-500" />,
            bg: "bg-amber-50/40 border-amber-200"
          },
          { 
            label: "Paid / Cleared", 
            value: `$${metrics.paidSum.toFixed(2)}`, 
            sub: `${metrics.paidCount} collections`, 
            icon: <CheckCircle2 className="h-5 w-5 text-emerald-500" />,
            bg: "bg-emerald-50/40 border-emerald-250"
          },
          { 
            label: "Total Fine Revenue", 
            value: `$${metrics.revenue.toFixed(2)}`, 
            sub: "Settle desk & digital", 
            icon: <TrendingUp className="h-5 w-5 text-indigo-600 animate-pulse" />,
            bg: "bg-indigo-50/30 border-indigo-200"
          },
        ].map((met, idx) => (
          <div key={idx} className={`p-5 rounded-xl border flex flex-col justify-between shadow-xs transition-all hover:shadow-sm ${met.bg}`}>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono text-neutral-550 uppercase font-semibold">{met.label}</span>
              {met.icon}
            </div>
            <div className="mt-4">
              <span className="text-2xl font-bold font-display text-neutral-900 leading-none block">{met.value}</span>
              <p className="text-[10px] text-neutral-450 mt-1">{met.sub}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Search and Filters bar */}
      <div className="bg-white border border-neutral-200 rounded-xl p-4 shadow-xs">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {/* Query Bar */}
          <div className="relative lg:col-span-2">
            <Search className="absolute left-3 top-3 h-3.5 w-3.5 text-neutral-400" />
            <input 
              type="text" 
              value={searchQuery}
              onChange={e => { setSearchQuery(e.target.value); setCurrentPage(1); }}
              placeholder="Search member name, book title or fine identifier UUID..."
              className="pl-9 pr-3 py-2 border border-neutral-300 rounded-lg text-xs bg-neutral-50 w-full outline-none focus:bg-white"
            />
          </div>

          {/* Status Select */}
          <div>
            <select
              value={statusFilter}
              onChange={e => { setStatusFilter(e.target.value as any); setCurrentPage(1); }}
              className="border border-neutral-300 rounded-lg text-xs py-2 px-3 bg-white w-full outline-none"
            >
              <option value="all">All Surcharge Statuses</option>
              <option value="unpaid">Unpaid Outstanding Dues</option>
              <option value="paid">Settled / Paid Charges</option>
            </select>
          </div>

          {/* Date Range Select */}
          <div>
            <select
              value={dateFilter}
              onChange={e => { setDateFilter(e.target.value as any); setCurrentPage(1); }}
              className="border border-neutral-300 rounded-lg text-xs py-2 px-3 bg-white w-full outline-none"
            >
              <option value="all">Settle Date: Anytime</option>
              <option value="7d">Incurred Last 7 Days</option>
              <option value="30d">Incurred Last 30 Days</option>
              <option value="this_month">Incurred This Month</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Grid Inventory Table */}
      <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-neutral-200 text-neutral-400 font-mono text-[10px] bg-neutral-50/50">
                <th className="py-3 px-4">Fine ID</th>
                <th onClick={() => handleSort("name")} className="py-3 px-4 cursor-pointer hover:bg-neutral-100 select-none">
                  Member Name <ArrowUpDown className="h-3 w-3 inline ml-1" />
                </th>
                <th className="py-3 px-4">Assigned Book Title</th>
                <th className="py-3 px-4">Fine Reason / Category</th>
                <th onClick={() => handleSort("amount")} className="py-3 px-4 text-center cursor-pointer hover:bg-neutral-100 select-none">
                  Amount <ArrowUpDown className="h-3 w-3 inline ml-1" />
                </th>
                <th onClick={() => handleSort("date")} className="py-3 px-4 text-center cursor-pointer hover:bg-neutral-100 select-none">
                  Incurred Date <ArrowUpDown className="h-3 w-3 inline ml-1" />
                </th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {paginatedFines.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-neutral-400 font-medium">No matching fine accounts found in archive.</td>
                </tr>
              ) : (
                paginatedFines.map(item => (
                  <tr key={item.id} className="hover:bg-neutral-50/50 transition-colors">
                    <td className="py-3.5 px-4 font-mono text-[10px] text-neutral-400 truncate max-w-[80px]" title={item.id}>
                      {item.id}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-neutral-800">{item.userName}</td>
                    <td className="py-3.5 px-4 truncate max-w-[150px]" title={item.bookTitle}>{item.bookTitle}</td>
                    <td className="py-3.5 px-4 text-neutral-500 text-[11px] font-sans">{item.reason}</td>
                    <td className="py-3.5 px-4 text-center font-mono font-bold text-neutral-900">${item.amount.toFixed(2)}</td>
                    <td className="py-3.5 px-4 text-center text-neutral-500 font-mono text-[11px]">{new Date(item.createdDate).toLocaleDateString()}</td>
                    <td className="py-3.5 px-4 text-center">
                      <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold border ${
                        item.paid 
                          ? "bg-emerald-50 text-emerald-800 border-emerald-250"
                          : "bg-red-50 text-red-700 border-red-200 animate-pulse"
                      }`}>
                        {item.paid ? <CheckCircle2 className="h-3 w-3 text-emerald-600" /> : <AlertTriangle className="h-3 w-3 text-red-500" />}
                        {item.paid ? "Paid" : "Unpaid"}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button 
                          onClick={() => setSelectedFine(item)}
                          className="p-1.5 rounded text-neutral-500 hover:text-black hover:bg-neutral-100 border border-neutral-200 cursor-pointer flex items-center gap-1 text-[10px]"
                          title="View Ledger Details"
                        >
                          <Eye className="h-3.5 w-3.5" /> Details
                        </button>
                        
                        {!item.paid && (
                          <button 
                            onClick={() => handleCollectFineDirect(item.id, item.amount)}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-semibold transition-colors shadow-xs cursor-pointer"
                          >
                            Collect
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        <div className="px-6 py-4 border-t border-neutral-200 bg-neutral-50/55 flex items-center justify-between text-xs text-neutral-500 font-mono">
          <span>Displaying <b>{paginatedFines.length}</b> of <b>{sortedFines.length}</b> overdue ledger accounts.</span>
          <div className="flex items-center gap-2">
            <button 
              onClick={() => handlePageChange("prev")} 
              disabled={currentPage === 1}
              className={`p-1 border border-neutral-300 rounded ${currentPage === 1 ? "opacity-40 cursor-not-allowed" : "hover:bg-neutral-100 cursor-pointer"}`}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span>Page <b>{currentPage}</b> of {totalPages}</span>
            <button 
              onClick={() => handlePageChange("next")}
              disabled={currentPage === totalPages}
              className={`p-1 border border-neutral-300 rounded ${currentPage === totalPages ? "opacity-40 cursor-not-allowed" : "hover:bg-neutral-100 cursor-pointer"}`}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* FINE DETAIL OVERLAY MODAL */}
      {selectedFine && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="relative w-full max-w-lg bg-white rounded-2xl border border-neutral-350 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="px-6 py-4 border-b border-neutral-150 bg-neutral-50 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Coins className="h-5 w-5 text-indigo-500" />
                <h3 className="font-display font-bold text-neutral-900 text-sm">Fine Ledger Report Details</h3>
              </div>
              <button 
                onClick={() => setSelectedFine(null)}
                className="p-1 rounded-lg text-neutral-400 hover:text-neutral-700 hover:bg-neutral-200 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Content Viewport */}
            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto text-left">
              
              {/* Member Block */}
              <div className="p-3 bg-neutral-50 border border-neutral-200 rounded-xl space-y-2">
                <span className="text-[9px] font-mono text-indigo-500 font-bold uppercase block tracking-wider">Member Information</span>
                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-neutral-400 block text-[10px]">Student / Legal Name</span>
                    <span className="font-semibold text-neutral-800">{selectedFine.userName}</span>
                  </div>
                  <div>
                    <span className="text-neutral-400 block text-[10px]">Membership Key Index</span>
                    <span className="font-mono text-neutral-600">{selectedFine.userId}</span>
                  </div>
                </div>
              </div>

              {/* Borrow Record Block */}
              <div className="space-y-3 bg-white border border-neutral-200 rounded-xl p-4">
                <span className="text-[9px] font-mono text-indigo-500 font-bold uppercase block tracking-wider">Borrow Session Coordinates</span>
                <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs md:grid-cols-2">
                  <div className="col-span-2">
                    <span className="text-neutral-400 block text-[10px]">Volume Title</span>
                    <span className="font-semibold text-neutral-800 break-words">{selectedFine.bookTitle}</span>
                  </div>
                  <div>
                    <span className="text-neutral-400 block text-[10px]">Date Checked Out</span>
                    <span className="font-mono text-neutral-600">{new Date(selectedFine.borrowedAt).toLocaleDateString()}</span>
                  </div>
                  <div>
                    <span className="text-neutral-400 block text-[10px]">Incurred Return Deadline</span>
                    <span className="font-mono text-red-600">{new Date(selectedFine.dueDate).toLocaleDateString()}</span>
                  </div>
                  <div>
                    <span className="text-neutral-400 block text-[10px]">Actual Volume Returned</span>
                    <span className="font-mono text-neutral-600">
                      {selectedFine.returnedAt ? new Date(selectedFine.returnedAt).toLocaleDateString() : "Still Outstanding (Unreturned)"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Financial Balance Block */}
              <div className="bg-neutral-50 border border-neutral-200 Rounded-xl p-4">
                <span className="text-[9px] font-mono text-indigo-500 font-bold uppercase block tracking-wider mb-2">Penal Balance Details</span>
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-neutral-450 block">Overdue Penalty Cumulative Surcharge</span>
                    <span className="text-xl font-bold font-display text-neutral-900">${selectedFine.amount.toFixed(2)}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-neutral-450 block">Payment State</span>
                    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${
                      selectedFine.paid 
                        ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                        : "bg-red-50 text-red-700 border-red-200"
                    }`}>
                      {selectedFine.paid ? "Paid / Cleared" : "Unpaid / Active Dues"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Payment History Block */}
              <div className="space-y-2">
                <span className="text-[9px] font-mono text-indigo-500 font-bold uppercase block tracking-wider">Fine Payment Event History Log</span>
                {finePaymentHistory.length === 0 ? (
                  <div className="p-4 border border-dashed border-neutral-200 rounded-xl bg-neutral-50/50 text-center text-xs text-neutral-400 font-sans">
                    <Clock className="h-4 w-4 mx-auto mb-1 text-neutral-300" />
                    No logged ledger payment attempts found for this record yet.
                  </div>
                ) : (
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {finePaymentHistory.map((act, index) => (
                      <div key={index} className="p-2.5 bg-neutral-50 border border-neutral-200 rounded-lg text-xs flex justify-between items-start">
                        <div className="space-y-0.5">
                          <span className="font-semibold text-neutral-800 block text-[11px]">{act.action}</span>
                          <span className="text-neutral-500 text-[10px] block leading-relaxed">{act.details}</span>
                        </div>
                        <span className="text-[9px] font-mono text-neutral-400 whitespace-nowrap">
                          {new Date(act.timestamp).toLocaleDateString()} {new Date(act.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Footer buttons */}
            <div className="px-6 py-4 border-t border-neutral-150 bg-neutral-50 flex justify-end gap-2">
              <button 
                type="button" 
                onClick={() => setSelectedFine(null)} 
                className="px-4 py-2 text-xs font-semibold border border-neutral-350 bg-white rounded-lg hover:bg-neutral-100 text-neutral-600 transition-colors"
              >
                Close View
              </button>
              
              {!selectedFine.paid && (
                <button 
                  onClick={() => handleCollectFineDirect(selectedFine.id, selectedFine.amount)}
                  className="px-5 py-2 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors shadow-sm"
                >
                  Collect Cash Penalty
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
