import React, { useState, useMemo } from "react";
import { 
  Coins, CreditCard, Landmark, CheckCircle2, AlertTriangle, ArrowLeft, ShieldCheck, 
  Wallet, BookOpen, Clock, Calendar, CheckSquare, Sparkles, User, Info, DollarSign, X
} from "lucide-react";
import { db } from "../services/db";
import { User as UserType } from "../types";

interface MyFinesProps {
  user: UserType;
  onNavigateTab: (tab: string) => void;
}

export default function MyFines({ user, onNavigateTab }: MyFinesProps) {
  const [trigger, setTrigger] = useState(0);
  
  // Checkout routing state
  const [checkoutFine, setCheckoutFine] = useState<any | null>(null);
  
  // Checkout Form Details
  const [paymentMethod, setPaymentMethod] = useState<"card" | "wallet" | "balance">("card");
  const [userNameField, setUserNameField] = useState(user.name);
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [balanceAgreement, setBalanceAgreement] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentCompleted, setPaymentCompleted] = useState(false);
  const [receiptTxId, setReceiptTxId] = useState("");

  // Raw DB queries
  const liveBorrows = useMemo(() => {
    return db.getBorrows().filter(r => r.userId === user.id);
  }, [trigger, user.id]);

  // Derived Fines List for this student user
  const studentFines = useMemo(() => {
    return liveBorrows
      .map(r => {
        const isOverdue = r.status === "overdue" || (r.status === "borrowed" && new Date(r.dueDate).getTime() < Date.now());
        let amount = r.fineAmount;
        if (isOverdue && amount === 0) {
          const daysLate = Math.max(1, Math.floor((Date.now() - new Date(r.dueDate).getTime()) / (24 * 60 * 60 * 1000)));
          amount = daysLate * 1.5;
        }

        if (amount <= 0) return null;

        const reason = r.status === "overdue" 
          ? "Unreturned copy late grace boundary surcharge" 
          : "Late returned copy grace penalty fee";

        return {
          id: r.id,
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
  }, [liveBorrows]);

  // Compute User Fine Metrics
  const metrics = useMemo(() => {
    let unpaidTotal = 0;
    let paidTotal = 0;

    studentFines.forEach(f => {
      if (f.paid) {
        paidTotal += f.amount;
      } else {
        unpaidTotal += f.amount;
      }
    });

    return {
      unpaidSum: unpaidTotal,
      paidSum: paidTotal
    };
  }, [studentFines]);

  // Trigger Payment Processing Simulation
  const handleProcessPaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkoutFine) return;

    if (paymentMethod === "card") {
      if (!cardNumber || !cardExpiry || !cardCvv) {
        alert("Please complete credit/debit card secure authorization fields.");
        return;
      }
    } else if (paymentMethod === "balance") {
      if (!balanceAgreement) {
        alert("You must acknowledge library student fund accounts offset parameters.");
        return;
      }
    }

    setIsProcessing(true);

    // Simulate modern tokenized payment delay
    setTimeout(() => {
      const txCode = `tx-pay-${Date.now().toString().substring(6)}`;
      
      // Update DB record
      const borrows = db.getBorrows();
      const idx = borrows.findIndex(r => r.id === checkoutFine.id);
      if (idx !== -1) {
        borrows[idx].fineAmount = checkoutFine.amount;
        borrows[idx].finePaid = true;
        db.saveBorrows(borrows);

        // System broadcast log activity
        db.logActivity(
          user.id,
          user.name,
          user.role,
          "Pay Fine",
          `Cleared penalty billing balance of $${checkoutFine.amount.toFixed(2)} on book "${checkoutFine.bookTitle}" (Tokenized ID Ref: ${txCode})`
        );

        // Add Instant Success Notification
        db.sendNotification(
          user.id,
          "Payment Receipt Cleared",
          `Gateway confirmed: $${checkoutFine.amount.toFixed(2)} penalty received for "${checkoutFine.bookTitle}". Verification UUID: ${txCode}.`,
          "success"
        );
      }

      setIsProcessing(false);
      setReceiptTxId(txCode);
      setPaymentCompleted(true);
      setTrigger(t => t + 1);
    }, 1800);
  };

  // Settle back to dashboard
  const handleReturnToFinesList = () => {
    setCheckoutFine(null);
    setPaymentCompleted(false);
    setReceiptTxId("");
    // resets
    setCardNumber("");
    setCardExpiry("");
    setCardCvv("");
    setBalanceAgreement(false);
  };

  // RENDER PORTAL switcher
  if (checkoutFine) {
    return (
      <div className="space-y-6 text-left" id="secure-billing-gateway">
        {/* Gateway Title */}
        <div className="flex items-center gap-3">
          <button 
            type="button" 
            onClick={handleReturnToFinesList}
            className="p-2 border border-slate-700 hover:border-slate-500 rounded-lg text-slate-300 hover:text-white transition-all cursor-pointer bg-white/5 shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="font-display text-xl font-bold text-white tracking-tight sm:text-2xl">Secure Fine Settle Channel</h1>
            <p className="text-xs text-slate-400 mt-0.5">Verified LibraryOS payment gateway. Settle your late return balance safely.</p>
          </div>
        </div>

        {paymentCompleted ? (
          /* SUCCESS SCREEN RECEIPT */
          <div className="mx-auto max-w-md bg-white border border-neutral-200 rounded-2xl p-6 md:p-8 shadow-2xl text-center text-neutral-900 animate-in fade-in zoom-in-95 duration-200">
            <div className="relative inline-flex items-center justify-center h-16 w-16 bg-emerald-100 rounded-full mb-6">
              <CheckCircle2 className="h-8 w-8 text-emerald-600 animate-bounce" />
            </div>
            
            <h2 className="font-display text-xl font-bold text-neutral-900">Surcharge Fully Cleared</h2>
            <p className="text-xs text-neutral-500 mt-2">The financial penalty billing for your book lease has been settled successfully.</p>
            
            <div className="bg-neutral-50 border border-neutral-150 rounded-xl p-4 mt-6 text-left space-y-3 font-sans text-xs">
              <div className="flex justify-between items-center pb-2 border-b border-neutral-200/50">
                <span className="text-neutral-450 uppercase text-[9px] font-mono font-bold">Transaction UUID</span>
                <span className="font-mono text-neutral-700 font-bold">{receiptTxId}</span>
              </div>
              <div className="flex justify-between items-center text-[11px]">
                <span className="text-neutral-450">Surcharge Ref Code:</span>
                <span className="text-neutral-800 font-medium font-mono">{checkoutFine.id}</span>
              </div>
              <div className="flex justify-between items-center text-[11px]">
                <span className="text-neutral-450">Assigned Book Loan:</span>
                <span className="text-neutral-800 font-semibold truncate max-w-[180px]">{checkoutFine.bookTitle}</span>
              </div>
              <div className="flex justify-between items-center text-[11px]">
                <span className="text-neutral-450">Billing Reason:</span>
                <span className="text-neutral-800">{checkoutFine.reason}</span>
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-neutral-200 text-sm font-bold">
                <span className="text-neutral-800 font-display">Paid Fine Settle Amount</span>
                <span className="text-emerald-600 font-mono">${checkoutFine.amount.toFixed(2)}</span>
              </div>
            </div>

            <div className="mt-8 space-y-3">
              <button
                type="button"
                onClick={handleReturnToFinesList}
                className="w-full text-center text-xs font-semibold py-3 bg-neutral-900 hover:bg-neutral-800 text-white rounded-lg transition-all shadow-sm cursor-pointer"
              >
                Return to My Fines Ledger
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab("user-dashboard")}
                className="w-full text-center text-xs font-semibold py-3 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 rounded-lg transition-all cursor-pointer"
              >
                Go to Cabinet Dashboard
              </button>
            </div>
          </div>
        ) : (
          /* ACTIVE SECURE PAYMENT SCREEN FORM */
          <div className="grid gap-6 md:grid-cols-3 items-start">
            
            {/* Fine Bill Summary Summary pane */}
            <div className="bg-white border border-neutral-200 rounded-xl p-5 shadow-xs text-neutral-800 md:col-span-1 space-y-4 text-left">
              <span className="text-[9px] font-mono uppercase bg-indigo-50 border border-indigo-100 text-indigo-700 px-2.5 py-1 rounded font-bold">Billing Receipt Statement</span>
              
              <div className="space-y-1">
                <span className="text-[10px] text-neutral-400 block uppercase font-mono font-bold">Surcharge Identifier</span>
                <span className="font-mono text-neutral-700 font-bold text-xs truncate block max-w-full" title={checkoutFine.id}>{checkoutFine.id}</span>
              </div>

              <div className="space-y-1 pb-3 border-b border-neutral-100">
                <span className="text-[10px] text-neutral-400 block uppercase font-mono font-bold">Incurred Book Volume</span>
                <span className="font-bold text-neutral-900 leading-tight block">{checkoutFine.bookTitle}</span>
              </div>

              <div className="space-y-3 font-sans text-xs pt-1">
                <div className="flex justify-between items-center">
                  <span className="text-neutral-450">Issue Base:</span>
                  <span className="text-neutral-700 font-medium">{checkoutFine.reason}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-neutral-450">Borrow Inception:</span>
                  <span className="text-neutral-700 font-mono">{new Date(checkoutFine.borrowedAt).toLocaleDateString()}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-neutral-450">Due Grace Deadline:</span>
                  <span className="text-red-500 font-mono font-semibold">{new Date(checkoutFine.dueDate).toLocaleDateString()}</span>
                </div>
                {checkoutFine.returnedAt && (
                  <div className="flex justify-between items-center">
                    <span className="text-neutral-450">Returned Date:</span>
                    <span className="text-neutral-700 font-mono">{new Date(checkoutFine.returnedAt).toLocaleDateString()}</span>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-neutral-250 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-neutral-450 block uppercase font-mono">Amount to pay</span>
                  <span className="text-2xl font-bold font-display text-neutral-900 leading-none block mt-1">${checkoutFine.amount.toFixed(2)}</span>
                </div>
                <Coins className="h-8 w-8 text-indigo-500 shrink-0" />
              </div>
            </div>

            {/* Payment Method selectors & forms */}
            <div className="bg-slate-900 border border-white/10 rounded-xl p-5 md:col-span-2 text-left space-y-6">
              <div>
                <h3 className="font-semibold text-white text-xs uppercase font-mono tracking-wider">Choose Instant Payment Method</h3>
                <p className="text-[11px] text-slate-400 mt-1">Select your secure transit point to pay off overdue arrears.</p>
              </div>

              {/* Payment Methods selector grid */}
              <div className="grid grid-cols-3 gap-3">
                {[
                  { id: "card", label: "Credit/Debit", sub: "Visa, Mastercard, Amex", icon: <CreditCard className="h-4 w-4" /> },
                  { id: "wallet", label: "Digital Wallet", sub: "Apple & G-Pay Link", icon: <Wallet className="h-4 w-4" /> },
                  { id: "balance", label: "Student Funds", sub: "Account Offset", icon: <Landmark className="h-4 w-4" /> },
                ].map(met => (
                  <button
                    type="button"
                    key={met.id}
                    onClick={() => setPaymentMethod(met.id as any)}
                    className={`p-3 rounded-lg border text-left transition-all cursor-pointer flex flex-col justify-between h-20 ${
                      paymentMethod === met.id
                        ? "border-indigo-500 bg-indigo-600/10 text-white ring-1 ring-indigo-500"
                        : "border-white/10 bg-white/5 text-slate-400 hover:border-white/20 hover:text-white"
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="text-xs font-semibold">{met.label}</span>
                      {met.icon}
                    </div>
                    <span className="text-[8px] font-mono block opacity-60 leading-normal">{met.sub}</span>
                  </button>
                ))}
              </div>

              {/* DYNAMIC FORMS ACCORDING TO TYPE */}
              <form onSubmit={handleProcessPaymentSubmit} className="space-y-4 pt-2">
                {paymentMethod === "card" && (
                  <div className="space-y-3">
                    <div>
                      <label className="text-[10px] font-mono font-semibold text-slate-400 block mb-1">SECURE CARDHOLDER NAME *</label>
                      <input 
                        required
                        type="text" 
                        value={userNameField}
                        onChange={e => setUserNameField(e.target.value)}
                        placeholder="Alex Harrison"
                        className="w-full text-xs border border-white/10 rounded-lg p-3 bg-white/5 outline-none focus:border-indigo-500" 
                      />
                    </div>
                    <div className="grid grid-cols-4 gap-3">
                      <div className="col-span-2">
                        <label className="text-[10px] font-mono font-semibold text-slate-400 block mb-1">CARD NUMBER BARCODE *</label>
                        <input 
                          required
                          type="text" 
                          maxLength={19}
                          value={cardNumber}
                          onChange={e => setCardNumber(e.target.value.replace(/[^\d ]/g, ''))}
                          placeholder="4111 2222 3333 4444" 
                          className="w-full text-xs border border-white/10 rounded-lg p-3 bg-white/5 outline-none focus:border-indigo-500 font-mono" 
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-mono font-semibold text-slate-400 block mb-1">EXPIRY (MM/YY) *</label>
                        <input 
                          required
                          type="text" 
                          maxLength={5}
                          value={cardExpiry}
                          onChange={e => setCardExpiry(e.target.value)}
                          placeholder="12/28" 
                          className="w-full text-xs border border-white/10 rounded-lg p-3 bg-white/5 outline-none focus:border-indigo-500 font-mono text-center" 
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-mono font-semibold text-slate-400 block mb-1">SECURE CVV *</label>
                        <input 
                          required
                          type="password" 
                          maxLength={4}
                          value={cardCvv}
                          onChange={e => setCardCvv(e.target.value.replace(/\D/g, ''))}
                          placeholder="•••" 
                          className="w-full text-xs border border-white/10 rounded-lg p-3 bg-white/5 outline-none focus:border-indigo-500 font-mono text-center" 
                        />
                      </div>
                    </div>
                  </div>
                )}

                {paymentMethod === "wallet" && (
                  <div className="p-4 bg-white/5 border border-white/10 rounded-lg space-y-3 font-sans text-xs">
                    <span className="text-[10px] uppercase font-mono font-bold text-indigo-400 block tracking-wider">Device Wallet Sync Ready</span>
                    <p className="text-slate-300 leading-relaxed text-[11px]">
                      A digital interface token has been shared. Settle this ${checkoutFine.amount.toFixed(2)} penalty instantly via your pre-registered Google Pay, Apple Pay, or Samsung wallet link.
                    </p>
                    <div className="flex items-center gap-2 text-[10px] font-mono text-emerald-400">
                      <ShieldCheck className="h-4 w-4 shrink-0" /> Verified biometric authentication channels.
                    </div>
                  </div>
                )}

                {paymentMethod === "balance" && (
                  <div className="space-y-3">
                    <div className="p-4 bg-white/5 border border-white/10 rounded-lg font-sans text-xs text-left">
                      <span className="text-[10px] uppercase font-mono font-bold text-indigo-400 block tracking-wider">Student Fund Account Offset</span>
                      <p className="text-slate-300 leading-relaxed text-[11px] mt-1">
                        Duct this penalty directly from your available student financial offset accounts or prepaid campus point card. Active membership balance: <span className="font-mono text-white">$45.00 available</span>
                      </p>
                    </div>

                    <div className="flex items-start gap-2 pt-2">
                      <input 
                        type="checkbox" 
                        id="bal_agreement_checkbox"
                        checked={balanceAgreement}
                        onChange={e => setBalanceAgreement(e.target.checked)}
                        className="h-4 w-4 rounded-sm border-white/20 bg-white/5 text-indigo-600 focus:ring-indigo-500 mt-0.5 cursor-pointer" 
                      />
                      <label htmlFor="bal_agreement_checkbox" className="text-[11px] text-slate-300 leading-relaxed cursor-pointer select-none">
                        I authorize LibraryOS to deduct ${checkoutFine.amount.toFixed(2)} from my pre-seeded student campus point fund to clear this outstanding late surcharge balance.
                      </label>
                    </div>
                  </div>
                )}

                {/* Secure Compliance Footer Alert */}
                <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-1.5 text-slate-400 text-[10px] font-mono">
                    <ShieldCheck className="h-4 w-4 text-emerald-500" />
                    <span>256-Bit SHA Encryption</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleReturnToFinesList}
                      className="px-4 py-2 border border-slate-700 bg-transparent rounded-lg text-slate-300 hover:text-white hover:bg-white/5 text-xs font-semibold cursor-pointer transition-colors"
                    >
                      Cancel Pay
                    </button>
                    <button
                      type="submit"
                      disabled={isProcessing}
                      className="px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-md shadow-indigo-500/10 cursor-pointer flex items-center gap-1.5 disabled:opacity-40"
                    >
                      {isProcessing ? (
                        <>
                          <div className="h-3 w-3 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
                          Processing Securely...
                        </>
                      ) : (
                        <>Confirm Payment of ${checkoutFine.amount.toFixed(2)}</>
                      )}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // STANDARD VIEW - USER'S OVERVIEW FINES TABLE LIST
  return (
    <div className="space-y-6 text-left" id="user-fines-cabinet">
      
      {/* Title */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-neutral-900 md:text-3xl">My Surcharges & Bill Ledger</h1>
          <p className="text-xs text-neutral-500 mt-1">Review overdue item penalties, track late return fees, and settle active billing cycles.</p>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid gap-4 grid-cols-2">
        <div className="bg-red-50 border border-red-200 p-5 rounded-xl flex flex-col justify-between shadow-xs hover:shadow-sm transition-all text-left">
          <div className="flex items-center justify-between text-neutral-550 uppercase font-mono text-[9px] font-bold">
            <span>Outstanding / Unpaid Fines</span>
            <AlertTriangle className="h-5 w-5 text-red-500" />
          </div>
          <div className="mt-4">
            <span className="text-3xl font-bold leading-none font-display text-red-700">${metrics.unpaidSum.toFixed(2)}</span>
            <p className="text-[10px] text-red-650 mt-1">Pending payments owed to campus library desk</p>
          </div>
        </div>

        <div className="bg-emerald-50 border border-emerald-200 p-5 rounded-xl flex flex-col justify-between shadow-xs hover:shadow-sm transition-all text-left">
          <div className="flex items-center justify-between text-neutral-550 uppercase font-mono text-[9px] font-bold">
            <span>Total History Settled Paid</span>
            <CheckCircle2 className="h-5 w-5 text-emerald-500" />
          </div>
          <div className="mt-4">
            <span className="text-3xl font-bold leading-none font-display text-emerald-800">${metrics.paidSum.toFixed(2)}</span>
            <p className="text-[10px] text-emerald-700 mt-1">Accumulated cleared transaction statements</p>
          </div>
        </div>
      </div>

      {/* Detail list Table */}
      <div className="bg-white border border-neutral-210 rounded-xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-neutral-200 text-neutral-400 font-mono text-[10px] bg-neutral-50/50">
                <th className="py-3 px-4">Fine ID</th>
                <th className="py-3 px-4">Assigned Book Title</th>
                <th className="py-3 px-4">Billing Issue Reason</th>
                <th className="py-3 px-4 text-center">Amount</th>
                <th className="py-3 px-4 text-center">Issue Incurred Date</th>
                <th className="py-3 px-4 text-center">Payment Status</th>
                <th className="py-3 px-4 text-right">Gate Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {studentFines.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-neutral-400 font-medium">You hold no active or historical financial fine records. Your account is fully clear!</td>
                </tr>
              ) : (
                studentFines.map(item => (
                  <tr key={item.id} className="hover:bg-neutral-50/55 transition-colors">
                    <td className="py-4 px-4 font-mono text-[10px] text-neutral-400 truncate max-w-[80px]" title={item.id}>
                      {item.id}
                    </td>
                    <td className="py-4 px-4 font-semibold text-neutral-900">{item.bookTitle}</td>
                    <td className="py-4 px-4 text-neutral-500">{item.reason}</td>
                    <td className="py-4 px-4 font-mono font-bold text-center text-neutral-900">${item.amount.toFixed(2)}</td>
                    <td className="py-4 px-4 text-center text-neutral-500 font-mono text-[11px]">{new Date(item.createdDate).toLocaleDateString()}</td>
                    <td className="py-4 px-4 text-center">
                      <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold border ${
                        item.paid 
                          ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                          : "bg-red-50 text-red-700 border-red-200 animate-pulse"
                      }`}>
                        {item.paid ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> : <AlertTriangle className="h-3.5 w-3.5 text-red-500" />}
                        {item.paid ? "Settled" : "Owed / Unpaid"}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-right">
                      {!item.paid ? (
                        <button
                          type="button"
                          onClick={() => setCheckoutFine(item)}
                          className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold shadow-xs transition-colors cursor-pointer"
                        >
                          Pay Now
                        </button>
                      ) : (
                        <span className="text-neutral-405 text-[11px] font-mono mr-1 italic">Settled</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
