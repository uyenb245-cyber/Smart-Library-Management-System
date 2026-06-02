import { useState, useMemo } from "react";
import { 
  FileCheck, FileText, ClipboardList, TrendingUp, AlertCircle, Users, 
  Download, Calendar, ShieldCheck, PieChart, Info, HelpCircle
} from "lucide-react";
import { db } from "../services/db";
import { User, Book, BorrowRecord, Role } from "../types";

export default function ReportsView() {
  const [activeReport, setActiveReport] = useState<"borrow" | "return" | "overdue" | "popular" | "activity">("borrow");

  // Load raw data
  const rawBooks = db.getBooks();
  const rawBorrows = db.getBorrows();
  const rawUsers = db.getUsers();
  const rawActivities = db.getActivities();

  // Compute live, categorized reports
  const borrowReportList = useMemo(() => {
    return rawBorrows.map(r => ({
      id: r.id,
      memberName: r.userName,
      bookTitle: r.bookTitle,
      borrowedDate: new Date(r.borrowedAt).toLocaleDateString(),
      dueDate: new Date(r.dueDate).toLocaleDateString(),
      status: r.status
    }));
  }, [rawBorrows]);

  const returnReportList = useMemo(() => {
    return rawBorrows
      .filter(r => r.returnedAt)
      .map(r => {
        const checkTime = new Date(r.borrowedAt).getTime();
        const retTime = new Date(r.returnedAt!).getTime();
        const daysKept = Math.round((retTime - checkTime) / (24 * 60 * 60 * 1000));
        
        return {
          id: r.id,
          memberName: r.userName,
          bookTitle: r.bookTitle,
          returnedDate: new Date(r.returnedAt!).toLocaleDateString(),
          daysKept,
          fineCollected: r.fineAmount > 0 && r.finePaid ? `$${r.fineAmount.toFixed(2)}` : "$0.00"
        };
      });
  }, [rawBorrows]);

  const overdueReportList = useMemo(() => {
    return rawBorrows
      .filter(r => r.status === "overdue" || (r.status === "borrowed" && new Date(r.dueDate).getTime() < Date.now()))
      .map(r => {
        const daysLate = Math.max(1, Math.floor((Date.now() - new Date(r.dueDate).getTime()) / (24 * 60 * 60 * 1000)));
        const computedFine = r.fineAmount > 0 ? r.fineAmount : (daysLate * 1.5);
        return {
          id: r.id,
          memberName: r.userName,
          bookTitle: r.bookTitle,
          dueDate: new Date(r.dueDate).toLocaleDateString(),
          daysLate,
          fineEstimated: `$${computedFine.toFixed(2)}`,
          finePaid: r.finePaid ? "Settled" : "Outstanding"
        };
      });
  }, [rawBorrows]);

  const popularBooksList = useMemo(() => {
    const borrowCounts: Record<string, { title: string; author: string; isbn: string; category: string; count: number }> = {};
    
    // Seed books
    rawBooks.forEach(b => {
      borrowCounts[b.id] = { title: b.title, author: b.author, isbn: b.isbn, category: b.category, count: 0 };
    });

    // Accumulate borrow counts
    rawBorrows.forEach(r => {
      if (borrowCounts[r.bookId]) {
        borrowCounts[r.bookId].count++;
      }
    });

    return Object.values(borrowCounts)
      .sort((a,b) => b.count - a.count)
      .slice(0, 20); // Top 20 popular
  }, [rawBooks, rawBorrows]);

  const memberActivityRoster = useMemo(() => {
    const counts: Record<string, { name: string; email: string; borrows: number; returns: number; pending: number; finesUnpaid: number }> = {};
    
    rawUsers
      .filter(u => u.role === Role.user)
      .forEach(u => {
        counts[u.id] = { name: u.name, email: u.email, borrows: 0, returns: 0, pending: 0, finesUnpaid: 0 };
      });

    rawBorrows.forEach(r => {
      if (counts[r.userId]) {
        if (r.status === "returned") {
          counts[r.userId].returns++;
        } else if (r.status === "pending_approval") {
          counts[r.userId].pending++;
        } else {
          counts[r.userId].borrows++;
          if (r.status === "overdue" && !r.finePaid) {
            counts[r.userId].finesUnpaid += r.fineAmount;
          }
        }
      }
    });

    return Object.values(counts).sort((a,b) => b.borrows - a.borrows);
  }, [rawUsers, rawBorrows]);

  // General KPIs summary indicators
  const reportsKPIs = useMemo(() => {
    const totalTransactions = rawBorrows.length;
    
    const overdueTotal = rawBorrows.filter(r => r.status === "overdue").length;
    
    const returnOnTime = rawBorrows
      .filter(r => r.returnedAt)
      .filter(r => new Date(r.returnedAt!).getTime() <= new Date(r.dueDate).getTime()).length;
    const totalReturned = rawBorrows.filter(r => r.returnedAt).length;
    const returnAcr = totalReturned > 0 ? ((returnOnTime / totalReturned) * 100).toFixed(0) : "100";

    const totalDuesUnpaid = rawBorrows
      .filter(r => !r.finePaid && r.fineAmount > 0)
      .reduce((sum, r) => sum + r.fineAmount, 0);

    return {
      totalTransactions,
      overdueTotal,
      returnAcr,
      totalDuesUnpaid
    };
  }, [rawBorrows]);

  // ACTUAL EXPORT TRIGGER FUNCTION (CSV GENERATION)
  const handleExportCSV = () => {
    let rows: string[][] = [];
    let filename = `LibraryOS_${activeReport}_Report_${new Date().toISOString().substring(0, 10)}.csv`;

    switch (activeReport) {
      case "borrow":
        rows = [
          ["Record ID", "Member Name", "Book Title", "Checkout Date", "Return Due Date", "Log Status"],
          ...borrowReportList.map(r => [r.id, r.memberName, r.bookTitle, r.borrowedDate, r.dueDate, r.status])
        ];
        break;
      case "return":
        rows = [
          ["Record ID", "Member Name", "Book Title", "Returned Date", "Days Kept", "Fine Collected"],
          ...returnReportList.map(r => [r.id, r.memberName, r.bookTitle, r.returnedDate, String(r.daysKept), r.fineCollected])
        ];
        break;
      case "overdue":
        rows = [
          ["Record ID", "Member Name", "Book Title", "Return due Date", "Days Overdue", "Estimated Fine Amount", "Fine Payment Status"],
          ...overdueReportList.map(r => [r.id, r.memberName, r.bookTitle, r.dueDate, String(r.daysLate), r.fineEstimated, r.finePaid])
        ];
        break;
      case "popular":
        rows = [
          ["Book Title", "Author", "ISBN Catalog", "Category", "Checkout Frequency"],
          ...popularBooksList.map(r => [r.title, r.author, r.isbn, r.category, String(r.count)])
        ];
        break;
      case "activity":
        rows = [
          ["Member Name", "Email Address", "Active Leases", "Completed Returns", "Pending review Requests", "Outstanding Unpaid Fines"],
          ...memberActivityRoster.map(r => [r.name, r.email, String(r.borrows), String(r.returns), String(r.pending), `$${r.finesUnpaid.toFixed(2)}`])
        ];
        break;
    }

    // Convert string arrays to proper CSV format
    const csvContent = "data:text/csv;charset=utf-8," 
      + rows.map(r => r.map(cell => `"${cell.replace(/"/g, '""')}"`).join(",")).join("\n");
      
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in-50 duration-200" id="reports">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-neutral-900 md:text-3xl">Resource Reports & Auditing</h1>
          <p className="text-xs text-neutral-500 mt-1">Generate live reports directly, verify historical metrics, and trigger spreadsheet exports.</p>
        </div>
        <button 
          onClick={handleExportCSV}
          className="inline-flex items-center gap-1.5 rounded-lg bg-black hover:bg-neutral-800 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-all cursor-pointer self-start sm:self-auto"
        >
          <Download className="h-4 w-4" /> Export Spreadsheet (CSV)
        </button>
      </div>

      {/* Reports mini cards summary */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4 font-mono text-left">
        {[
          { label: "Audit Log Size", value: reportsKPIs.totalTransactions, desc: "Seeded borrow records size", icon: <ClipboardList className="h-4.5 w-4.5 text-neutral-500" /> },
          { label: "Active Overdues", value: reportsKPIs.overdueTotal, desc: "Late checkouts registered", icon: <AlertCircle className="h-4.5 w-4.5 text-red-500" /> },
          { label: "Return Accuracy Rate", value: `${reportsKPIs.returnAcr}%`, desc: "Ratio returned on schedule", icon: <TrendingUp className="h-4.5 w-4.5 text-emerald-500" /> },
          { label: "Unpaid Fine Reserves", value: `$${reportsKPIs.totalDuesUnpaid.toFixed(2)}`, desc: "Accumulated cash logs due", icon: <Calendar className="h-4.5 w-4.5 text-purple-500" /> }
        ].map((met, idx) => (
          <div key={idx} className="bg-white border border-neutral-200 rounded-xl p-4 flex flex-col justify-between shadow-xs">
            <div className="flex items-center justify-between opacity-85 text-[10px] uppercase font-bold text-neutral-400">
              <span>{met.label}</span>
              {met.icon}
            </div>
            <div className="mt-4">
              <span className="text-xl font-bold text-neutral-900 font-display">{met.value}</span>
              <p className="text-[9px] text-neutral-400 mt-1">{met.desc}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Toggles bar */}
      <div className="flex gap-2 border-b border-neutral-200 pb-3 mb-4 flex-wrap sm:flex-nowrap">
        {[
          { id: "borrow", label: "Borrow Reports", desc: "Checkout transactions" },
          { id: "return", label: "Return Lead Times", desc: "Return latency history" },
          { id: "overdue", label: "Overdue Registers", desc: "Late student records" },
          { id: "popular", label: "Book Circulation", desc: "Popular library titles" },
          { id: "activity", label: "Member Activity", desc: "Individual stats" }
        ].map((opt, i) => (
          <button
            key={i}
            onClick={() => setActiveReport(opt.id as any)}
            className={`flex-1 text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
              activeReport === opt.id 
                ? "bg-white border-neutral-300 shadow-sm" 
                : "border-transparent bg-neutral-100 hover:bg-neutral-200/50"
            }`}
          >
            <span className="text-xs font-bold text-neutral-950 block">{opt.label}</span>
            <span className="text-[9px] text-neutral-400 font-mono tracking-wide mt-0.5 block">{opt.desc}</span>
          </button>
        ))}
      </div>

      {/* Live Selected Report Spreadsheets */}
      <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden shadow-xs">
        
        {/* Title Indicator */}
        <div className="px-5 py-3.5 bg-neutral-50/50 border-b border-neutral-200 flex items-center justify-between">
          <span className="text-xs font-bold text-neutral-800 uppercase tracking-wider font-mono">
            Structured Ledger ({
              activeReport === "borrow" ? borrowReportList.length :
              activeReport === "return" ? returnReportList.length :
              activeReport === "overdue" ? overdueReportList.length :
              activeReport === "popular" ? popularBooksList.length : memberActivityRoster.length
            } items)
          </span>
          <span className="text-[10px] text-neutral-400 font-mono">Automatic Live Generation</span>
        </div>

        {/* Dynamic Display Tables */}
        <div className="overflow-x-auto max-h-[500px]">
          
          {/* 1. Borrow records audit */}
          {activeReport === "borrow" && (
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b text-neutral-400 font-mono text-[9px] bg-neutral-50 uppercase">
                  <th className="py-2.5 px-4">Record UUID</th>
                  <th className="py-2.5 px-4">Member Name</th>
                  <th className="py-2.5 px-4">Checked-out Book</th>
                  <th className="py-2.5 px-4">Borrow Date</th>
                  <th className="py-2.5 px-4">Return due Date</th>
                  <th className="py-2.5 px-4 text-right">Log Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 font-sans">
                {borrowReportList.map(r => (
                  <tr key={r.id} className="hover:bg-neutral-50/40">
                    <td className="py-3 px-4 font-mono text-neutral-400 text-[10px]">{r.id}</td>
                    <td className="py-3 px-4 font-semibold text-neutral-800">{r.memberName}</td>
                    <td className="py-3 px-4 truncate max-w-[200px]" title={r.bookTitle}>{r.bookTitle}</td>
                    <td className="py-3 px-4 font-mono text-[10px] text-neutral-500">{r.borrowedDate}</td>
                    <td className="py-3 px-4 font-mono text-[10px] text-neutral-500">{r.dueDate}</td>
                    <td className="py-3 px-4 text-right">
                      <span className={`px-2 py-0.5 rounded-full font-sans text-[9px] font-bold border capitalize ${
                        r.status === "borrowed" ? "bg-emerald-50 text-emerald-700 border-emerald-200" :
                        r.status === "overdue" ? "bg-red-50 text-red-700 border-red-200" :
                        r.status === "returned" ? "bg-blue-50 text-blue-700 border-blue-200" : "bg-neutral-105 text-neutral-500"
                      }`}>{r.status.replace("_", " ")}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {/* 2. Return reports details */}
          {activeReport === "return" && (
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b text-neutral-400 font-mono text-[9px] bg-neutral-50 uppercase">
                  <th className="py-2.5 px-4">Record UUID</th>
                  <th className="py-2.5 px-4">Member Name</th>
                  <th className="py-2.5 px-4 font-semibold text-neutral-800">Checked-out Book</th>
                  <th className="py-2.5 px-4">Returned Date</th>
                  <th className="py-2.5 px-4 text-center">Total Days Kept</th>
                  <th className="py-2.5 px-4 text-right font-bold">Fines Collected</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 font-mono text-[11px]">
                {returnReportList.map(r => (
                  <tr key={r.id} className="hover:bg-neutral-50/40">
                    <td className="py-3 px-4 text-neutral-450">{r.id}</td>
                    <td className="py-3 px-4 font-sans font-semibold text-neutral-800">{r.memberName}</td>
                    <td className="py-3 px-4 font-sans truncate max-w-[200px]" title={r.bookTitle}>{r.bookTitle}</td>
                    <td className="py-3 px-4 text-neutral-500">{r.returnedDate}</td>
                    <td className="py-3 px-4 text-center font-bold text-neutral-800">{r.daysKept} days</td>
                    <td className="py-3 px-4 text-right text-emerald-600 font-bold">{r.fineCollected}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {/* 3. Overdue student reports */}
          {activeReport === "overdue" && (
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b text-neutral-400 font-mono text-[9px] bg-neutral-50 uppercase">
                  <th className="py-2.5 px-4">Record UUID</th>
                  <th className="py-2.5 px-4">Member Name</th>
                  <th className="py-2.5 px-4 font-semibold text-neutral-800">Checked-out Book</th>
                  <th className="py-2.5 px-4 font-sans">Return due Date</th>
                  <th className="py-2.5 px-4 text-center">Days Overdue</th>
                  <th className="py-2.5 px-4 text-center">Late Fee Accumulating</th>
                  <th className="py-2.5 px-4 text-right">Payment Stage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 font-mono text-[11px]">
                {overdueReportList.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-neutral-450 font-sans">All loans settled safely. No outstanding overdue lists.</td>
                  </tr>
                ) : (
                  overdueReportList.map(r => (
                    <tr key={r.id} className="hover:bg-neutral-50/40 text-left">
                      <td className="py-3 px-4 text-neutral-400">{r.id}</td>
                      <td className="py-3 px-4 font-sans font-semibold text-neutral-800">{r.memberName}</td>
                      <td className="py-3 px-4 font-sans truncate max-w-[200px]">{r.bookTitle}</td>
                      <td className="py-3 px-4 text-neutral-500">{r.dueDate}</td>
                      <td className="py-3 px-4 text-center text-red-600 font-bold leading-tight">{r.daysLate} Days Late</td>
                      <td className="py-3 px-4 text-center text-red-700 font-semibold">{r.fineEstimated}</td>
                      <td className="py-3 px-4 text-right">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase font-sans border ${
                          r.finePaid === "Settled" ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-red-50 text-red-700 border-red-200 animate-pulse"
                        }`}>{r.finePaid}</span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {/* 4. Book circulation statistics */}
          {activeReport === "popular" && (
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b text-neutral-400 font-mono text-[9px] bg-neutral-50 uppercase">
                  <th className="py-2.5 px-4">Circulation Rank</th>
                  <th className="py-2.5 px-4">Book Title</th>
                  <th className="py-2.5 px-4">Author</th>
                  <th className="py-2.5 px-4">ISBN</th>
                  <th className="py-2.5 px-4">Subject Category</th>
                  <th className="py-2.5 px-4 text-right">Checkout Frequency</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 font-sans">
                {popularBooksList.map((r, idx) => (
                  <tr key={r.isbn} className="hover:bg-neutral-50/40">
                    <td className="py-3 px-4 font-mono font-bold text-neutral-900 text-center">#{idx + 1}</td>
                    <td className="py-3 px-4 font-semibold text-neutral-800">{r.title}</td>
                    <td className="py-3 px-4 text-neutral-500">{r.author}</td>
                    <td className="py-3 px-4 font-mono text-[10px] text-neutral-400">{r.isbn}</td>
                    <td className="py-3 px-4"><span className="bg-neutral-100 text-neutral-700 text-[10px] font-medium px-2 py-0.5 rounded">{r.category}</span></td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-blue-600">{r.count} loans</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {/* 5. Member activity statistics roster */}
          {activeReport === "activity" && (
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b text-neutral-400 font-mono text-[9px] bg-neutral-50 uppercase">
                  <th className="py-2.5 px-4">Member Name</th>
                  <th className="py-2.5 px-4">Email Profile</th>
                  <th className="py-2.5 px-4 text-center">Active Leases</th>
                  <th className="py-2.5 px-4 text-center">Completed Drops</th>
                  <th className="py-2.5 px-4 text-center">Pending Approvals</th>
                  <th className="py-2.5 px-4 text-right font-bold">Outstanding Unpaid Fines</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 font-sans">
                {memberActivityRoster.map(r => (
                  <tr key={r.email} className="hover:bg-neutral-50/40">
                    <td className="py-3 px-4 font-semibold text-neutral-800">{r.name}</td>
                    <td className="py-3 px-4 font-mono text-neutral-400 text-[10px]">{r.email}</td>
                    <td className="py-3 px-4 text-center font-mono">{r.borrows} books</td>
                    <td className="py-3 px-4 text-center font-mono">{r.returns} items</td>
                    <td className="py-3 px-4 text-center font-mono text-amber-600">{r.pending} requests</td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-red-600">
                      {r.finesUnpaid > 0 ? `$${r.finesUnpaid.toFixed(2)}` : "$0.00"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

        </div>
      </div>

      {/* Audit compliance notes */}
      <div className="bg-neutral-50 border border-neutral-250 p-4 rounded-xl text-xs text-neutral-500 text-left flex items-start gap-2">
        <ShieldCheck className="h-4.5 w-4.5 text-blue-500 shrink-0 mt-0.5" />
        <div>
          <span className="font-bold text-neutral-800 block mb-0.5">Audit Security Compliance</span>
          This workspace is configured securely according to general Prisma schema rules. Reports generate in real-time based on local storage indexes without violating database integrity. Exported spreadsheets conform instantly to academic standard tables.
        </div>
      </div>
    </div>
  );
}
