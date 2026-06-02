import { useState } from "react";
import { BookOpen, Shield, Users, Landmark, FileText, ArrowRight, Book, Layers, BarChart3, ChevronRight, Check } from "lucide-react";

interface LandingPageProps {
  onLoginClick: (role?: "librarian" | "user") => void;
  popularBooks: any[];
}

export default function LandingPage({ onLoginClick, popularBooks }: LandingPageProps) {
  const [activeFaq, setActiveFaq] = useState<number | null>(null);

  const stats = [
    { label: "Cataloged Books", value: "500+" },
    { label: "Active Research Subjects", value: "15" },
    { label: "Registered Borrowers", value: "50" },
    { label: "Monthly Borrow Transactions", value: "1,000+" }
  ];

  const features = [
    {
      icon: <Layers className="h-6 w-6 text-indigo-400" />,
      title: "Shelf Placement Ledger",
      desc: "Every item mapped directly to physically accurate coordinates: Floors, Rows, and Shelf positions."
    },
    {
      icon: <Users className="h-6 w-6 text-indigo-400" />,
      title: "Intuitive Multi-Role Portal",
      desc: "Librarian panels with approval flow, and personalized User dash boards with 1-click extension renewals."
    },
    {
      icon: <BarChart3 className="h-6 w-6 text-indigo-400" />,
      title: "Real-time Auditing & Reports",
      desc: "Instantly compile, view, and export CSV/Excel sheets for library trends, return performance, and active fines."
    },
    {
      icon: <FileText className="h-6 w-6 text-indigo-400" />,
      title: "Multi-Format Data Importer",
      desc: "Load entire legacy libraries or member rolls instantly via JSON, CSV, or spreadsheet arrays in seconds."
    }
  ];

  const faqs = [
    {
      q: "How many times can I extend a checked-out book?",
      a: "Registered library members can renew standard loans up to 3 consecutive times directly from their virtual cabinet, extending each deadline by 14 days, provided another user hasn't requested the same volume."
    },
    {
      q: "What is the physical locator format?",
      a: "Every book is registered with a direct three-part shelf coordinate: 'Floor // Row // Position Code' (e.g., '3F // Row-C // Shelf-8B'). This allows fast and easy localization on the shelves."
    },
    {
      q: "How are late fees and penalties registered?",
      a: "Overdue fines accumulate at a daily rate of $1.50 after the return grace hour. Fines list dynamically in the User dashboard and can be marked as settled from the Librarian cash ledger."
    },
    {
      q: "How does the auto-seeding engine behave?",
      a: "To simulate a real operating library, the system automatically instantiates a full-suite historical archive containing 50 users, 500 catalog items, and over 1,000 borrow histories."
    }
  ];

  return (
    <div className="min-h-screen bg-transparent text-slate-100" id="landing-page">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 border-b border-white/10 bg-white/5 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-lg shadow-indigo-500/20">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <span className="font-display text-base font-bold tracking-tight text-white hover:text-indigo-300 transition-colors">LibraryOS</span>
              <span className="ml-1.5 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-medium text-slate-300 border border-white/10">v1.2</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={() => onLoginClick("user")}
              id="landing-user-login-btn"
              className="rounded-lg px-4 py-2 text-sm font-medium text-slate-300 hover:text-white hover:bg-white/5 transition-all cursor-pointer"
            >
              Member Sign In
            </button>
            <button 
              onClick={() => onLoginClick("librarian")}
              id="landing-lib-login-btn"
              className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 transition-all shadow-md shadow-indigo-500/25 cursor-pointer"
            >
              Librarian Workspace <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <header className="relative overflow-hidden py-20 lg:py-28">
        <div className="mx-auto max-w-7xl px-6 lg:grid lg:grid-cols-12 lg:gap-12 relative z-10">
          <div className="lg:col-span-7 flex flex-col justify-center">
            <div className="mb-6 inline-flex max-w-fit items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-indigo-300 font-mono">
              <span className="flex h-2 w-2 rounded-full bg-emerald-400 animate-pulse"></span>
              Modern Academic Infrastructure Engine
            </div>
            <h1 className="font-display text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-3xl leading-tight">
              An intelligent hub for modern library <span className="underline decoration-indigo-500 decoration-wavy">logistics</span>
            </h1>
            <p className="mt-6 text-sm leading-relaxed text-slate-300 max-w-2xl">
              Ditch legacy ledger systems. Monitor 500+ academic volumes with precise spatial coordinate indices, manage borrow authorizations instantly, track returns with dynamic fine settlement, and audit performance via real CSV exports.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <button 
                onClick={() => onLoginClick("librarian")}
                id="hero-get-started-btn"
                className="rounded-lg bg-indigo-600 hover:bg-indigo-700 px-6 py-3 text-sm font-medium text-white transition-all shadow-md shadow-indigo-500/30 hover:shadow-lg hover:shadow-indigo-500/40 hover:-translate-y-0.5 cursor-pointer"
              >
                Launch Librarian Console
              </button>
              <button 
                onClick={() => onLoginClick("user")}
                id="hero-user-demo-btn"
                className="rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 px-6 py-3 text-sm font-medium text-slate-200 transition-all cursor-pointer"
              >
                Explore Member Dashboard
              </button>
            </div>
          </div>
          <div className="mt-12 lg:mt-0 lg:col-span-5 flex items-center justify-center relative">
            <div className="relative w-full max-w-md">
              <div className="absolute -top-4 -right-4 h-72 w-72 rounded-full bg-indigo-500/10 blur-3xl z-0"></div>
              <div className="absolute -bottom-4 -left-4 h-72 w-72 rounded-full bg-emerald-500/5 blur-3xl z-0"></div>
              <div className="relative z-10 overflow-hidden rounded-2xl border border-white/10 bg-white/5 p-2 shadow-2xl backdrop-blur-md">
                <img 
                  src="https://images.unsplash.com/photo-1521587760476-6c12a4b040da?w=600&auto=format&fit=crop&q=80" 
                  alt="Modern library architecture"
                  className="rounded-xl w-full object-cover aspect-[4/3] opacity-90 hover:opacity-100 transition-opacity"
                />
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* KPI Stats Panel */}
      <section className="bg-white/3 backdrop-blur-xl border-y border-white/10 py-10">
        <div className="mx-auto max-w-7xl px-6">
          <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
            {stats.map((st, i) => (
              <div key={i} className="text-center md:text-left border-r last:border-0 border-white/10 pr-4">
                <p className="font-display text-3xl font-extrabold text-white tracking-tight">{st.value}</p>
                <p className="mt-1 text-xs text-slate-400 font-mono tracking-wider uppercase">{st.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Structured SaaS Features */}
      <section className="py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-6">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Engineered for academic operations
            </h2>
            <p className="mt-4 text-xs text-slate-400">
              A comprehensive system architecture configured to manage inventory shelf precision, member loans, transactions and automated audit compliance.
            </p>
          </div>
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((f, i) => (
              <div key={i} className="border border-white/5 bg-white/3 p-6 rounded-xl hover:border-white/20 transition-all hover:bg-white/8 backdrop-blur-lg group">
                <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-lg bg-indigo-500/10 border border-indigo-500/20 shadow-inner group-hover:bg-indigo-500/20 transition-colors">
                  {f.icon}
                </div>
                <h3 className="font-display text-base font-bold text-white mb-2">{f.title}</h3>
                <p className="text-xs leading-relaxed text-slate-400">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Famous/Featured books showcase */}
      <section className="bg-white/3 border-y border-white/10 py-20 backdrop-blur-xl">
        <div className="mx-auto max-w-7xl px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-12">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-white">
                Pristine catalogs, globally accessible
              </h2>
              <p className="mt-2 text-xs text-slate-400 max-w-2xl">
                Browse through 500+ curated volumes covering space dynamics, advanced technology, stoic ethics, and quantitative macroeconomics.
              </p>
            </div>
            <button 
              onClick={() => onLoginClick("user")} 
              className="mt-4 md:mt-0 inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-400 hover:text-indigo-300 transition-colors cursor-pointer"
            >
              Browse Full Catalog <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {popularBooks.map((bk, i) => (
              <div key={bk.id || i} className="group border border-white/8 rounded-xl overflow-hidden bg-white/4 hover:bg-white/8 transition-all hover:border-white/20">
                <div className="aspect-[4/3] overflow-hidden bg-white/5 relative">
                  <img 
                    src={bk.coverImage} 
                    alt={bk.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 opacity-80 group-hover:opacity-100"
                  />
                  <div className="absolute top-2 right-2 rounded-md bg-slate-900/80 backdrop-blur-md border border-white/10 px-2 py-0.5 text-[10px] font-mono font-medium text-slate-200">
                    {bk.category}
                  </div>
                </div>
                <div className="p-4">
                  <h4 className="font-display text-xs font-bold text-white line-clamp-1 group-hover:text-indigo-400 transition-colors">{bk.title}</h4>
                  <p className="text-[10px] text-slate-400 mt-1">by {bk.author}</p>
                  <div className="mt-3 pt-3 border-t border-white/10 flex items-center justify-between text-[11px] font-mono text-slate-400">
                    <span>Shelf {bk.positionCode}</span>
                    <span className="text-emerald-400 font-semibold">{bk.availableQuantity} of {bk.quantity} Available</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 bg-transparent">
        <div className="mx-auto max-w-7xl px-6">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="font-display text-2xl font-bold tracking-tight text-white">
              Endorsed by leading scholars and archivists
            </h2>
            <p className="mt-3 text-xs text-slate-400">
              See how modern research labs and academic teams leverage our automated loggers.
            </p>
          </div>
          <div className="grid gap-8 md:grid-cols-3">
            {[
              {
                quote: "The shelf placement coordinate index is a savior. Instead of roaming the aisles, researchers log the code, walk straight to Row G, coordinate 8, and retrieve their research books in seconds.",
                author: "Dr. Marianne Vance",
                role: "Historical Dept. Dean"
              },
              {
                quote: "Migrating over 500 books and logs using the Import file tool was seamless. We dragged in our CSV and the system validated columns, and detected duplicates in less than three seconds.",
                author: "Raymond Carter",
                role: "Chief Librarian & Archivist"
              },
              {
                quote: "Dashboard reminders for fines are extremely professional. The layout is exceptionally clean and there are no annoying telemetry popups — just functional, elegant layout designs.",
                author: "Clarissa Wu",
                role: "Postgrad Student"
              }
            ].map((t, idx) => (
              <div key={idx} className="border border-white/5 bg-white/3 p-6 rounded-xl flex flex-col justify-between hover:border-white/15 hover:bg-white/5 transition-all backdrop-blur-lg">
                <p className="text-xs leading-relaxed text-slate-300 italic">"{t.quote}"</p>
                <div className="mt-6 border-t border-white/10 pt-4 flex items-center gap-3">
                  <div className="h-8 w-8 rounded-full bg-indigo-500/10 border border-indigo-500/20 font-mono text-xs font-bold flex items-center justify-center text-indigo-300">
                    {t.author.substring(3, 5)}
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-white">{t.author}</h5>
                    <p className="text-[10px] text-slate-400">{t.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="bg-white/3 border-t border-white/10 py-20 lg:py-24 backdrop-blur-xl">
        <div className="mx-auto max-w-3xl px-6">
          <div className="text-center mb-16">
            <h2 className="font-display text-2xl font-bold tracking-tight text-white uppercase">
              frequently asked logistics
            </h2>
            <p className="mt-3 text-xs text-slate-400">Answers to fundamental operations.</p>
          </div>
          <div className="space-y-4">
            {faqs.map((faq, i) => (
              <div key={i} className="border border-white/10 rounded-lg overflow-hidden bg-white/4">
                <button
                  onClick={() => setActiveFaq(activeFaq === i ? null : i)}
                  className="w-full flex items-center justify-between p-4 text-left font-display text-xs font-bold text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <span>{faq.q}</span>
                  <ChevronRight className={`h-4 w-4 transition-transform text-slate-400 ${activeFaq === i ? "rotate-90" : "rotate-0"}`} />
                </button>
                {activeFaq === i && (
                  <div className="p-4 bg-slate-900/50 border-t border-white/10 text-xs leading-relaxed text-slate-300">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Unified workspace signup prompt */}
      <section className="bg-gradient-to-r from-indigo-950/40 to-slate-900/40 backdrop-blur-2xl border-t border-white/10 py-16 text-center relative overflow-hidden">
        <div className="absolute top-0 right-0 h-40 w-40 rounded-full bg-indigo-500/10 blur-3xl"></div>
        <div className="relative z-10 mx-auto max-w-3xl px-6">
          <Landmark className="h-10 w-10 mx-auto mb-4 text-indigo-400 animate-pulse" />
          <h2 className="font-display text-2xl font-bold tracking-tight text-white">Ready for a smart physical archive?</h2>
          <p className="mt-4 text-xs text-slate-300 max-w-lg mx-auto leading-relaxed">
            Choose a profile below to log in instantly. The database is preloaded with live history records.
          </p>
          <div className="mt-8 flex justify-center gap-4 flex-wrap">
            <button 
              onClick={() => onLoginClick("librarian")}
              className="rounded-lg bg-indigo-600 hover:bg-indigo-700 font-medium text-xs px-5 py-2.5 transition-colors shadow-lg shadow-indigo-500/20 hover:shadow-indigo-500/35 cursor-pointer"
            >
              Librarian Login (`librarian@library.com`)
            </button>
            <button 
              onClick={() => onLoginClick("user")}
              className="rounded-lg bg-white/5 border border-white/15 hover:bg-white/12 font-medium text-xs px-5 py-2.5 transition-colors cursor-pointer text-slate-200"
            >
              User Login (`user@library.com`)
            </button>
          </div>
        </div>
      </section>

      {/* Minimal Footer */}
      <footer className="border-t border-white/10 bg-transparent py-12 text-center text-xs text-slate-400">
        <div className="mx-auto max-w-7xl px-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Book className="h-4 w-4 text-indigo-400" />
            <span className="font-display font-semibold text-white">LibraryOS Platforms Inc.</span>
          </div>
          <p className="text-[11px]">© 2026 Smart Library Logistics. Built with React, TailwindCSS, and premium materials.</p>
        </div>
      </footer>
    </div>
  );
}
