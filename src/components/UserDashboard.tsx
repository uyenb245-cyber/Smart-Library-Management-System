import { useState, useMemo } from "react";
import { 
  BookOpen, Clock, Heart, Coins, Search, Compass, Book, Bookmark, Sparkles, 
  ChevronRight, Calendar, Info, RefreshCcw, CheckCircle, ArrowLeftRight, HelpCircle 
} from "lucide-react";
import { db } from "../services/db";
import { User, Book as BookType, BorrowRecord, Announcement, Notification } from "../types";

interface UserDashboardProps {
  user: User;
  onNavigateTab: (tab: string) => void;
}

export default function UserDashboard({ user, onNavigateTab }: UserDashboardProps) {
  const [trigger, setTrigger] = useState(0);

  // Search parameters for catalog drawer
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  // Load live data from simulated DB
  const liveBooks = useMemo(() => db.getBooks(), [trigger]);
  const liveBorrows = useMemo(() => db.getBorrows().filter(r => r.userId === user.id), [trigger, user.id]);
  const liveAnnouncements = useMemo(() => db.getAnnouncements().slice(0, 10), [trigger]);
  const liveNotifications = useMemo(() => db.getNotifications().filter(n => n.userId === user.id).slice(0, 8), [trigger, user.id]);
  const favoritesList = useMemo(() => db.getFavorites(), [trigger]);

  // Compute stats
  const stats = useMemo(() => {
    // Currently checked out: status = borrowed or overdue
    const checkedOut = liveBorrows.filter(r => r.status === "borrowed" || r.status === "overdue");
    
    // Due soon: checked out books where due date is within 3 days from now
    const now = Date.now();
    const threeDaysMs = 3 * 24 * 60 * 60 * 1000;
    const dueSoon = checkedOut.filter(r => {
      const due = new Date(r.dueDate).getTime();
      return (due - now) > 0 && (due - now) < threeDaysMs;
    }).length;

    // Fines Outstanding
    const unpaidFines = liveBorrows
      .filter(r => r.fineAmount > 0 && !r.finePaid)
      .reduce((sum, r) => sum + r.fineAmount, 0);

    return {
      checkedOutCount: checkedOut.length,
      dueSoon,
      favoritesCount: favoritesList.length,
      unpaidFines
    };
  }, [liveBorrows, favoritesList]);

  // Filter lists for Books Grid
  const categories = useMemo(() => {
    const list = new Set(liveBooks.map(b => b.category));
    return ["All", ...Array.from(list)];
  }, [liveBooks]);

  // Dynamic recommendations (pick books in user favorites cat or random tech books)
  const recommendedBooks = useMemo(() => {
    return liveBooks
      .filter(b => b.availableQuantity > 0)
      .slice(12, 16); // take 4 diverse pieces
  }, [liveBooks]);

  const newArrivals = useMemo(() => {
    return [...liveBooks].sort((a,b) => new Date(b.addedAt).getTime() - new Date(a.addedAt).getTime()).slice(0, 4);
  }, [liveBooks]);

  const popularBooks = useMemo(() => {
    return liveBooks.slice(42, 46); // static slice of popular pieces
  }, [liveBooks]);

  // Catalog search filter
  const filteredCatalog = useMemo(() => {
    return liveBooks.filter(b => {
      const matchesSearch = b.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            b.author.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            b.isbn.includes(searchQuery);
      const matchesCategory = selectedCategory === "All" || b.category === selectedCategory;
      return matchesSearch && matchesCategory;
    }).slice(0, 50); // limit to 50 for layout speed
  }, [liveBooks, searchQuery, selectedCategory]);

  // Action Triggers
  const handleRequestBorrow = (bookId: string) => {
    const res = db.requestBorrow(user.id, bookId);
    if (typeof res === "string") {
      alert(res);
    } else {
      alert(`Borrow request submitted for "${res.bookTitle}". Please wait for librarian approval.`);
      setTrigger(t => t + 1);
    }
  };

  const handleRenew = (recordId: string) => {
    const res = db.renewBook(recordId);
    if (typeof res === "string") {
      alert(res);
    } else {
      alert(`Loan extended by 14 days! Current deadline: ${new Date(res.dueDate).toLocaleDateString()}`);
      setTrigger(t => t + 1);
    }
  };

  const handleReturnRequest = (recordId: string) => {
    const success = db.processReturn(recordId);
    if (success) {
      alert("Returned successfully! Place the book in safe drops.");
      setTrigger(t => t + 1);
    } else {
      alert("Error logging return checkout.");
    }
  };

  const handleToggleFavorite = (bookId: string) => {
    db.toggleFavorite(bookId);
    setTrigger(t => t + 1);
  };

  return (
    <div className="space-y-8" id="user-dashboard">
      {/* Dynamic Welcoming Card */}
      <div className="relative overflow-hidden rounded-2xl bg-neutral-900 px-6 py-8 sm:px-8 text-white shadow-lg text-left">
        <div className="absolute top-0 right-0 h-44 w-44 rounded-full bg-blue-700/20 blur-3xl"></div>
        <div className="relative z-10 max-w-2xl">
          <span className="text-[10px] uppercase tracking-widest font-mono text-blue-400 font-bold bg-blue-900/40 px-2.5 py-1 rounded">MEMBER IDENTITY CARD</span>
          <h1 className="font-display text-2xl font-bold tracking-tight text-white mt-4 sm:text-3xl">Welcome back, {user.name}!</h1>
          <p className="text-xs text-neutral-400 mt-2 leading-relaxed">
            Your membership code <span className="font-mono text-white font-semibold">{user.membershipId}</span> is fully active. You have access to we are extending our libraryOperating Hours on weekends. We will now be open Saturday.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href="#quick-search" className="rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-semibold text-white transition-colors">
              Submit Borrow Request
            </a>
            <button onClick={() => onNavigateTab("user-browse")} className="rounded-lg bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 px-4 py-2 text-xs font-semibold text-neutral-300 transition-colors">
              Explore 500+ Volume Index
            </button>
          </div>
        </div>
      </div>

      {/* Member KPIs Row */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4 lg:gap-6">
        {[
          { label: "Currently Leased", value: stats.checkedOutCount, desc: "Active book loans", icon: <BookOpen className="h-4 w-4" />, color: "bg-white text-neutral-900 border border-neutral-200" },
          { label: "Approaching Due", value: stats.dueSoon, desc: "Return due soon 48h", icon: <Clock className="h-4 w-4" />, color: "bg-white text-amber-600 border border-neutral-200" },
          { label: "Starred Favorites", value: stats.favoritesCount, desc: "Saved to quick shelves", icon: <Heart className="h-4 w-4" />, color: "bg-white text-red-500 border border-neutral-200" },
          { label: "Unpaid Fine Rate", value: `$${stats.unpaidFines.toFixed(2)}`, desc: "Outstanding penalty charges", icon: <Coins className="h-4 w-4" />, color: stats.unpaidFines > 0 ? "bg-red-50 text-red-700 border border-red-200" : "bg-white text-emerald-600 border border-neutral-250" },
        ].map((met, idx) => (
          <div key={idx} className={`p-4 rounded-xl flex flex-col justify-between text-left shadow-xs transition-transform hover:-translate-y-0.5 ${met.color}`}>
            <div className="flex items-center justify-between text-xs font-medium opacity-80">
              <span>{met.label}</span>
              {met.icon}
            </div>
            <div className="mt-4">
              <span className="text-2xl font-bold font-display leading-tight">{met.value}</span>
              <p className="text-[10px] text-neutral-400 mt-1">{met.desc}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Active Checkouts shelf list */}
      <div className="bg-white border border-neutral-250 p-5 rounded-xl shadow-xs text-left">
        <h3 className="font-display font-medium text-sm text-neutral-900 mb-4 flex items-center gap-2">
          <Bookmark className="h-4 w-4 text-blue-600" /> My Active Borrow Shelf
        </h3>
        
        {liveBorrows.filter(r => r.status !== "returned").length === 0 ? (
          <div className="p-10 border border-dashed border-neutral-200 rounded-xl bg-neutral-50/50 text-center text-xs text-neutral-500">
            <Compass className="h-8 w-8 mx-auto mb-2 text-neutral-300" />
            <p className="font-medium">You hold no active loans currently on loan.</p>
            <p className="text-[10px] text-neutral-400 mt-1">Search the catalog below to request a copy from shelves.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 text-neutral-400 text-[10px] font-mono">
                  <th className="py-2.5">Book Title</th>
                  <th className="py-2.5">Borrow Date</th>
                  <th className="py-2.5">Return Due Date</th>
                  <th className="py-2.5 text-center">Renewed Times</th>
                  <th className="py-2.5 text-center">Session Status</th>
                  <th className="py-2.5 text-right">Self Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {liveBorrows.filter(r => r.status !== "returned").map(item => {
                  const isLate = new Date(item.dueDate).getTime() < Date.now();
                  const isPending = item.status === "pending_approval";
                  
                  return (
                    <tr key={item.id} className="hover:bg-neutral-50/20">
                      <td className="py-4 font-semibold text-neutral-900">{item.bookTitle}</td>
                      <td className="py-4 text-[10px] font-mono text-neutral-400">
                        {isPending ? "Awaiting validation" : new Date(item.borrowedAt).toLocaleDateString()}
                      </td>
                      <td className="py-4 text-[10px] font-mono font-semibold">
                        {isPending ? "-" : (
                          <span className={isLate ? "text-red-600 underline decoration-wavy" : "text-neutral-700"}>
                            {new Date(item.dueDate).toLocaleDateString()}
                          </span>
                        )}
                      </td>
                      <td className="py-4 text-center font-mono">{isPending ? "-" : `${item.renewedCount} / 3`}</td>
                      <td className="py-4 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-semibold border ${
                          isPending 
                            ? "bg-amber-50 border-amber-200 text-amber-700" 
                            : isLate || item.status === "overdue"
                              ? "bg-red-50 border-red-200 text-red-700"
                              : "bg-emerald-50 border-emerald-200 text-emerald-700"
                        }`}>
                          {isPending ? "Awaiting Approval" : isLate || item.status === "overdue" ? "Overdue" : "On Loan"}
                        </span>
                      </td>
                      <td className="py-4 text-right flex items-center justify-end gap-1.5">
                        {!isPending && (
                          <>
                            <button 
                              onClick={() => handleRenew(item.id)}
                              disabled={item.renewedCount >= 3}
                              className={`rounded text-[10px] px-2 py-1.5 font-bold transition-all border ${
                                item.renewedCount >= 3 
                                  ? "border-neutral-200 text-neutral-400 bg-neutral-50 cursor-not-allowed" 
                                  : "border-neutral-300 text-neutral-700 hover:bg-neutral-50"
                              }`}
                              title={item.renewedCount >= 3 ? "Max renewals reached" : "Renew for 14 more days"}
                            >
                              Renew
                            </button>
                            <button 
                              onClick={() => handleReturnRequest(item.id)}
                              className="bg-black text-white rounded text-[10px] px-2 py-1.5 font-bold hover:bg-neutral-800 transition-all cursor-pointer"
                              title="Drop off copy back"
                            >
                              Return Book
                            </button>
                          </>
                        )}
                        {isPending && (
                          <span className="text-[10px] text-neutral-400 italic">Librarian review phase</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* QUICK SEARCH & DIRECT REQUEST DRAWER */}
      <div className="bg-white border border-neutral-250 p-6 rounded-xl shadow-xs scroll-mt-24 text-left" id="quick-search">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h3 className="font-display font-medium text-sm text-neutral-900 flex items-center gap-1.5">
              <Compass className="h-4 w-4 text-emerald-600" /> Unified Shelf Picker Center
            </h3>
            <p className="text-[10px] text-neutral-400">Search the offline archives of 500 books and drop instant borrow requests.</p>
          </div>
          <div className="flex gap-2 flex-wrap sm:flex-nowrap">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-neutral-400" />
              <input 
                type="text" 
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search Title, Author, ISBN..." 
                className="pl-8 pr-3 py-1.5 border border-neutral-300 rounded-lg text-xs bg-neutral-50 w-full sm:w-48 outline-none focus:bg-white"
              />
            </div>
            <select 
              value={selectedCategory}
              onChange={e => setSelectedCategory(e.target.value)}
              className="border border-neutral-300 rounded-lg text-xs py-1.5 px-3 bg-neutral-50 outline-none"
            >
              {categories.map((cat, i) => (
                <option key={i} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Dynamic results layout */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 max-h-[460px] overflow-y-auto pr-1">
          {filteredCatalog.length === 0 ? (
            <div className="col-span-full py-16 text-center text-xs text-neutral-400 font-medium">No archived books match current indices. Try sorting otherwise.</div>
          ) : (
            filteredCatalog.map(bk => {
              const isFav = favoritesList.includes(bk.id);
              const totalOut = bk.quantity - bk.availableQuantity;
              
              return (
                <div key={bk.id} className="border border-neutral-200 rounded-xl overflow-hidden bg-neutral-50 p-3 flex flex-col justify-between transition-all hover:bg-white hover:border-neutral-300">
                  <div>
                    <div className="aspect-[4/3] rounded-lg overflow-hidden bg-neutral-100 relative mb-3">
                      <img src={bk.coverImage} alt={bk.title} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                      <button 
                        onClick={() => handleToggleFavorite(bk.id)}
                        className="absolute top-1.5 right-1.5 h-6.5 w-6.5 bg-white/95 rounded-full flex items-center justify-center border shadow-xs hover:scale-105 active:scale-95"
                      >
                        <Heart className={`h-3 w-3 ${isFav ? "text-red-500 fill-red-500" : "text-neutral-400"}`} />
                      </button>
                    </div>
                    <span className="text-[8px] font-mono text-neutral-400 uppercase font-bold bg-neutral-100 px-1.5 py-0.5 rounded">{bk.category}</span>
                    <h4 className="font-display text-xs font-bold text-neutral-900 mt-2 line-clamp-1" title={bk.title}>{bk.title}</h4>
                    <p className="text-[10px] text-neutral-500">by {bk.author}</p>
                    <div className="mt-3 flex items-center justify-between text-[10px] font-mono text-neutral-400">
                      <span>Shelf {bk.positionCode}</span>
                      <span className={bk.availableQuantity === 0 ? "text-red-500 font-semibold" : "text-emerald-600 font-medium"}>
                        {bk.availableQuantity} of {bk.quantity} in Stock
                      </span>
                    </div>
                  </div>
                  <button 
                    onClick={() => handleRequestBorrow(bk.id)}
                    disabled={bk.availableQuantity <= 0}
                    className={`w-full mt-3 rounded-lg py-1.5 text-[11px] font-medium transition-colors cursor-pointer ${
                      bk.availableQuantity <= 0 
                        ? "bg-neutral-200 text-neutral-400 cursor-not-allowed" 
                        : "bg-black text-white hover:bg-neutral-800"
                    }`}
                  >
                    {bk.availableQuantity <= 0 ? "Out of Stock" : "Borrow Request"}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Recommended bento grid */}
      <div className="grid gap-6 lg:grid-cols-12 text-left">
        {/* Recommended Books showcase */}
        <div className="lg:col-span-8 bg-white border border-neutral-200 p-5 rounded-xl shadow-xs">
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="h-4 w-4 text-yellow-500 animate-spin" />
            <h3 className="font-display font-medium text-sm text-neutral-900">Custom Curated Academic Volumes</h3>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {recommendedBooks.map((bk, i) => (
              <div key={bk.id || i} className="border border-neutral-100 p-3 rounded-lg flex gap-3 hover:bg-neutral-50 bg-neutral-50/50">
                <img src={bk.coverImage} alt={bk.title} referrerPolicy="no-referrer" className="h-16 w-11 object-cover rounded shadow-xs" />
                <div className="flex-1 min-w-0">
                  <h4 className="text-xs font-bold text-neutral-900 truncate" title={bk.title}>{bk.title}</h4>
                  <p className="text-[10px] text-neutral-400 mt-0.5">by {bk.author}</p>
                  <p className="text-[10px] text-neutral-500 mt-1 line-clamp-1">{bk.description}</p>
                  <button onClick={() => handleRequestBorrow(bk.id)} className="text-[10px] text-blue-600 font-semibold hover:underline mt-2 inline-flex items-center gap-0.5">
                    1-Click Request <ChevronRight className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* User alerts widget */}
        <div className="lg:col-span-4 bg-white border border-neutral-200 p-5 rounded-xl shadow-xs">
          <h3 className="font-display font-medium text-sm text-neutral-900 mb-4">Personal Broadcast Bulletins</h3>
          <div className="space-y-3.5 max-h-56 overflow-y-auto">
            {liveNotifications.length === 0 ? (
              <p className="text-xs text-neutral-400 py-6 text-center">No broadcast alerts reported.</p>
            ) : (
              liveNotifications.map(not => (
                <div key={not.id} className="text-left border-l-2 p-1 pl-3 border-neutral-200 bg-neutral-25">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-bold text-neutral-800">{not.title}</span>
                    <span className="text-neutral-400">{new Date(not.createdAt).toLocaleDateString()}</span>
                  </div>
                  <p className="text-[10px] text-neutral-500 mt-1 leading-normal">{not.message}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Announcements panel board */}
      <div className="bg-white border border-neutral-200 p-5 rounded-xl shadow-xs text-left">
        <h3 className="font-display font-medium text-sm text-neutral-900 mb-4 uppercase tracking-wider text-neutral-400 font-mono text-[10px]">Latest Campus Bulletins</h3>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 max-h-[300px] overflow-y-auto pr-1">
          {liveAnnouncements.length === 0 ? (
            <div className="col-span-full py-8 text-center text-xs text-neutral-400">Announcements channel is completely quiet.</div>
          ) : (
            liveAnnouncements.map(ann => (
              <div key={ann.id} className={`p-4 rounded-lg border text-left flex flex-col justify-between ${
                ann.priority === "high" 
                  ? "bg-red-25/55 border-red-100" 
                  : ann.priority === "medium" 
                    ? "bg-amber-25/55 border-amber-100" 
                    : "bg-white border-neutral-200 shadow-xs"
              }`}>
                <div>
                  <div className="flex items-center justify-between">
                    <span className={`px-1.5 py-0.2 rounded text-[8px] font-mono uppercase font-bold ${
                      ann.priority === "high" ? "bg-red-200 text-red-800" : "bg-neutral-100 text-neutral-600"
                    }`}>{ann.priority}</span>
                    <span className="text-[8px] text-neutral-400 font-mono">{new Date(ann.createdAt).toLocaleDateString()}</span>
                  </div>
                  <h4 className="text-xs font-bold text-neutral-900 mt-2 leading-tight">{ann.title}</h4>
                  <p className="text-[10px] text-neutral-500 mt-2 leading-normal">{ann.content}</p>
                </div>
                <div className="mt-4 pt-2.5 border-t border-neutral-100 text-[9px] text-neutral-400 font-mono flex items-center justify-between">
                  <span>Desk: {ann.authorName}</span>
                  <span className="text-emerald-600 flex items-center gap-0.5"><CheckCircle className="h-2.5 w-2.5" /> Authenticated</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
