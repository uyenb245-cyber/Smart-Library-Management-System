import { useState, useMemo } from "react";
import { 
  ClipboardList, CheckCircle2, XCircle, AlertTriangle, Coins, 
  Search, Filter, MapPin, Eye, Calendar, UserCheck 
} from "lucide-react";
import { db } from "../services/db";
import { BorrowRecord } from "../types";

export default function LibrarianApprovalsView() {
  const [trigger, setTrigger] = useState(0);
  const [filterStatus, setFilterStatus] = useState<"all" | "pending_approval" | "borrowed" | "overdue" | "returned">("all");
  const [searchQuery, setSearchQuery] = useState("");

  const borrowsList = useMemo(() => {
    return db.getBorrows();
  }, [trigger]);

  const filteredBorrows = useMemo(() => {
    return borrowsList.filter(r => {
      const matchesSearch = r.userName.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            r.bookTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            r.id.includes(searchQuery);
                            
      const matchesStatus = filterStatus === "all" || r.status === filterStatus;
      return matchesSearch && matchesStatus;
    });
  }, [borrowsList, searchQuery, filterStatus]);

  const handleApprove = (id: string) => {
    const success = db.approveBorrow(id);
    if (success) {
      setTrigger(t => t + 1);
    } else {
      alert("Error: Stock depleted. Books cannot be disbursed unless stock is > 0.");
    }
  };

  const handleReject = (id: string) => {
    if (confirm("Reject selected approval request?")) {
      db.rejectBorrow(id);
      setTrigger(t => t + 1);
    }
  };

  const handleReturn = (id: string) => {
    const success = db.processReturn(id);
    if (success) {
      setTrigger(t => t + 1);
    }
  };

  const handleCollectFine = (id: string) => {
    const success = db.payFine(id);
    if (success) {
      setTrigger(t => t + 1);
    }
  };

  return (
    <div className="space-y-6 text-left" id="librarian-approvals">
      {/* View Title */}
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-neutral-900 md:text-3xl">Approvals & Returns Console</h1>
        <p className="text-xs text-neutral-500 mt-1">Accept queue checkout requests, log book drops, and settle cash overdue fines.</p>
      </div>

      {/* Control bar */}
      <div className="bg-white border border-neutral-200 rounded-xl p-4 shadow-xs">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="relative sm:col-span-2">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-neutral-400" />
            <input 
              type="text" 
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search by User Name, Book Title or transaction UUID..."
              className="pl-8 pr-3 py-1.5 border border-neutral-300 bg-neutral-50 rounded-lg text-xs w-full outline-none focus:bg-white"
            />
          </div>
          <div>
            <select 
              value={filterStatus}
              onChange={e => setFilterStatus(e.target.value as any)}
              className="border border-neutral-300 rounded-lg text-xs py-1.5 px-3 bg-white w-full outline-none"
            >
              <option value="all">All loan status channels</option>
              <option value="pending_approval">Pending approval</option>
              <option value="borrowed">Checked Out (Active)</option>
              <option value="overdue">Overdue Arrears</option>
              <option value="returned">Successfully Returned</option>
            </select>
          </div>
        </div>
      </div>

      {/* Roster table */}
      <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-neutral-200 text-neutral-400 font-mono text-[9px] uppercase bg-neutral-50/50">
                <th className="py-2.5 px-4">UUID</th>
                <th className="py-2.5 px-4">Member Account</th>
                <th className="py-2.5 px-4 font-semibold text-neutral-800">Archived Title</th>
                <th className="py-2.5 px-4 text-center">Spanning dates</th>
                <th className="py-2.5 px-4 text-center font-bold">Fines status</th>
                <th className="py-2.5 px-4 text-center">loan status</th>
                <th className="py-2.5 px-4 text-right">desk authorizations</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {filteredBorrows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-neutral-400">No active borrow histories match chosen log metrics.</td>
                </tr>
              ) : (
                filteredBorrows.map(rec => {
                  const isLate = rec.status === "borrowed" && new Date(rec.dueDate).getTime() < Date.now();
                  const penalty = rec.fineAmount > 0;
                  
                  return (
                    <tr key={rec.id} className="hover:bg-neutral-50/30">
                      <td className="py-4 px-4 font-mono text-[10px] text-neutral-450">{rec.id}</td>
                      <td className="py-4 px-4 font-semibold text-neutral-800">{rec.userName}</td>
                      <td className="py-4 px-4 truncate max-w-[170px]" title={rec.bookTitle}>{rec.bookTitle}</td>
                      <td className="py-4 px-4 text-center">
                        <div className="flex flex-col text-[10px] text-neutral-500 font-mono">
                          <span>Out: {new Date(rec.borrowedAt).toLocaleDateString()}</span>
                          <span>Due: {new Date(rec.dueDate).toLocaleDateString()}</span>
                          {rec.returnedAt && (
                            <span className="text-blue-600 font-semibold">Drop: {new Date(rec.returnedAt).toLocaleDateString()}</span>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-4 text-center font-mono">
                        {penalty ? (
                          <div className="flex flex-col text-[10px]">
                            <span className="text-red-700 font-bold">${rec.fineAmount.toFixed(2)}</span>
                            <span className={rec.finePaid ? "text-emerald-600 font-semibold" : "text-red-500 font-semibold"}>
                              ({rec.finePaid ? "Paid" : "Unpaid"})
                            </span>
                          </div>
                        ) : (
                          <span className="text-neutral-400">-</span>
                        )}
                      </td>
                      <td className="py-4 px-4 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold border capitalize ${
                          rec.status === "pending_approval" ? "bg-amber-50 border-amber-200 text-amber-700 font-semibold text-[8px]" :
                          rec.status === "overdue" || isLate ? "bg-red-50 border-red-200 text-red-700 font-bold leading-none animate-pulse" :
                          rec.status === "returned" ? "bg-blue-50 border-blue-200 text-blue-700 font-medium" :
                          "bg-emerald-50 border-emerald-200 text-emerald-800 font-semibold"
                        }`}>{rec.status.replace("_", " ")}</span>
                      </td>
                      <td className="py-4 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {/* Approve Reject for pending */}
                          {rec.status === "pending_approval" && (
                            <>
                              <button 
                                onClick={() => handleApprove(rec.id)}
                                className="bg-emerald-500 hover:bg-emerald-600 text-white rounded px-2.5 py-1 text-[10px] font-semibold flex items-center gap-0.5"
                                title="Approve borrow disbursement"
                              >
                                Approve
                              </button>
                              <button 
                                onClick={() => handleReject(rec.id)}
                                className="border border-red-200 hover:bg-red-50 text-red-500 rounded px-2 py-1 text-[10px] font-semibold"
                              >
                                Reject
                              </button>
                            </>
                          )}

                          {/* Settle for Active checkouts */}
                          {(rec.status === "borrowed" || rec.status === "overdue" || isLate) && (
                            <button 
                              onClick={() => handleReturn(rec.id)}
                              className="bg-black hover:bg-neutral-800 text-white rounded px-2.5 py-1 text-[10px] font-semibold"
                            >
                              Process Return
                            </button>
                          )}

                          {/* Pay fine */}
                          {rec.status === "returned" && penalty && !rec.finePaid && (
                            <button 
                              onClick={() => handleCollectFine(rec.id)}
                              className="border border-green-500 hover:bg-green-50 text-green-700 rounded px-2 py-1 text-[10px] font-semibold flex items-center gap-0.5"
                            >
                              <Coins className="h-3 w-3" /> Pay Fine
                            </button>
                          )}
                          
                          {rec.status === "returned" && (!penalty || rec.finePaid) && (
                            <span className="text-[10px] text-neutral-400 font-mono">Closed</span>
                          )}
                        </div>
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
  );
}
