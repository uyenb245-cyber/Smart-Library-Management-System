import React, { useState, useMemo } from "react";
import { 
  Users, UserPlus, Search, ShieldCheck, Mail, Phone, Calendar, 
  Layers, Bookmark, XCircle, Plus 
} from "lucide-react";
import { db } from "../services/db";
import { User, Role } from "../types";

export default function LibrarianMembersView() {
  const [trigger, setTrigger] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | Role.user | Role.librarian>("all");

  const [showAddModal, setShowAddModal] = useState(false);
  const [addForm, setAddForm] = useState({
    name: "", email: "", phone: "", isLibrarian: false
  });

  const usersList = useMemo(() => {
    return db.getUsers();
  }, [trigger]);

  const filteredUsers = useMemo(() => {
    return usersList.filter(u => {
      const matchesSearch = u.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            u.membershipId.includes(searchQuery);
                            
      const matchesRole = roleFilter === "all" || u.role === roleFilter;
      return matchesSearch && matchesRole;
    });
  }, [usersList, searchQuery, roleFilter]);

  // Count active checkouts per user for rendering numbers
  const checkoutStats = useMemo(() => {
    const list = db.getBorrows();
    const map: Record<string, number> = {};
    
    list.forEach(r => {
      if (r.status === "borrowed" || r.status === "overdue") {
        map[r.userId] = (map[r.userId] || 0) + 1;
      }
    });

    return map;
  }, [trigger]);

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addForm.name || !addForm.email) {
      alert("Name and email are required properties.");
      return;
    }

    const res = db.register(addForm.email, addForm.name, addForm.phone || "N/A", addForm.isLibrarian);
    if (typeof res === "string") {
      alert(res);
    } else {
      setShowAddModal(false);
      setAddForm({ name: "", email: "", phone: "", isLibrarian: false });
      setTrigger(t => t + 1);
    }
  };

  return (
    <div className="space-y-6 text-left" id="member-registry">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-neutral-900 md:text-3xl">Member Directory Register</h1>
          <p className="text-xs text-neutral-500 mt-1">Syllabus coordinators and active students possessing checkout tokens.</p>
        </div>
        <button 
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-black hover:bg-neutral-800 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors self-start sm:self-auto cursor-pointer"
        >
          <UserPlus className="h-4 w-4" /> Add New Member
        </button>
      </div>

      {/* Query panel */}
      <div className="bg-white border border-neutral-200 rounded-xl p-4 shadow-xs">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="relative sm:col-span-2">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-neutral-400" />
            <input 
              type="text" 
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search by Name, Email, or membership ID series..."
              className="pl-8 pr-3 py-1.5 border border-neutral-300 bg-neutral-50 rounded-lg text-xs w-full outline-none focus:bg-white"
            />
          </div>
          <div>
            <select 
              value={roleFilter}
              onChange={e => setRoleFilter(e.target.value as any)}
              className="border border-neutral-300 rounded-lg text-xs py-1.5 px-3 bg-white w-full outline-none"
            >
              <option value="all">All security permissions</option>
              <option value="user">Standard User (Member)</option>
              <option value="librarian">Librarian (Manager)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Roster list */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filteredUsers.length === 0 ? (
          <div className="col-span-full py-16 text-center text-xs text-neutral-400 font-medium">No system profiles found. Try checking synonyms.</div>
        ) : (
          filteredUsers.map(usr => {
            const outCount = checkoutStats[usr.id] || 0;
            const isLib = usr.role === Role.librarian;
            
            return (
              <div key={usr.id} className="bg-white border border-neutral-200 rounded-xl p-4 shadow-xs hover:border-neutral-300 transition-all text-left flex flex-col justify-between">
                <div className="flex items-start gap-3">
                  {usr.avatarUrl ? (
                    <img src={usr.avatarUrl} alt={usr.name} referrerPolicy="no-referrer" className="h-10 w-10 rounded-full border object-cover bg-neutral-100" />
                  ) : (
                    <div className="h-10 w-10 rounded-full bg-neutral-100 font-bold text-xs flex items-center justify-center text-neutral-700">
                      {usr.name.substring(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h3 className="text-xs font-bold text-neutral-900 leading-tight truncate">{usr.name}</h3>
                      <span className={`px-1.5 py-0.2 rounded text-[8px] font-mono leading-none tracking-wide text-[8px] ${
                        isLib ? "bg-blue-50 border border-blue-200 text-blue-700" : "bg-neutral-100 text-neutral-600 border border-neutral-200"
                      }`}>{isLib ? "Librarian" : "Member"}</span>
                    </div>
                    <span className="text-[10px] text-neutral-400 font-mono font-medium block mt-0.5">{usr.membershipId}</span>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-neutral-100 grid grid-cols-2 gap-2 text-[10px] text-neutral-500 font-sans">
                  <div className="flex items-center gap-1">
                    <Mail className="h-3.5 w-3.5 text-neutral-400 shrink-0" />
                    <span className="truncate" title={usr.email}>{usr.email}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Phone className="h-3.5 w-3.5 text-neutral-400 shrink-0" />
                    <span>{usr.phone || "N/A"}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-neutral-400 shrink-0" />
                    <span>Joined: {new Date(usr.joinedAt).toLocaleDateString()}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Bookmark className="h-3 w-3 text-neutral-400 shrink-0" />
                    <span className="font-bold text-neutral-800">{outCount} outstanding</span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* DEDICATED ADD USER MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl border border-neutral-200 w-full max-w-sm overflow-hidden shadow-2xl animate-in zoom-in-95 leading-normal">
            <div className="px-5 py-4 bg-neutral-900 text-white flex items-center justify-between">
              <h3 className="text-sm font-bold font-display">Create System Profile</h3>
              <button onClick={() => setShowAddModal(false)} className="text-neutral-400 hover:text-white"><XCircle className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleCreateSubmit} className="p-5 space-y-4">
              <div>
                <label className="text-[10px] font-mono font-semibold text-neutral-400 block mb-1">FULL NAME *</label>
                <input required type="text" value={addForm.name} onChange={e => setAddForm({...addForm, name: e.target.value})} className="w-full text-xs border border-neutral-300 rounded-lg p-2.5 outline-none focus:border-black" placeholder="e.g. Alex Henderson" />
              </div>
              <div>
                <label className="text-[10px] font-mono font-semibold text-neutral-400 block mb-1">EMAIL ADDRESS *</label>
                <input required type="email" value={addForm.email} onChange={e => setAddForm({...addForm, email: e.target.value})} className="w-full text-xs border border-neutral-300 rounded-lg p-2.5 outline-none focus:border-black" placeholder="e.g. alex@university.com" />
              </div>
              <div>
                <label className="text-[10px] font-mono font-semibold text-neutral-400 block mb-1">MOBILE CONTACT (PHONE)</label>
                <input type="text" value={addForm.phone} onChange={e => setAddForm({...addForm, phone: e.target.value})} className="w-full text-xs border border-neutral-300 rounded-lg p-2.5 outline-none focus:border-black" placeholder="e.g. 555-0811" />
              </div>
              <div className="flex items-center gap-2 border-t border-neutral-100 pt-3">
                <input type="checkbox" id="user_staff_box" checked={addForm.isLibrarian} onChange={e => setAddForm({...addForm, isLibrarian: e.target.checked})} className="h-4 w-4 text-black border-neutral-300 rounded-sm" />
                <label htmlFor="user_staff_box" className="text-xs font-semibold text-neutral-700">Assign Librarian staff access</label>
              </div>
              <div className="flex justify-end gap-2 pt-4 border-t border-neutral-150">
                <button type="type" onClick={() => setShowAddModal(false)} className="px-4 py-2 text-xs font-semibold rounded-lg hover:bg-neutral-100 text-neutral-600 transition-colors">Cancel</button>
                <button type="submit" className="px-5 py-2 text-xs font-semibold rounded-lg bg-black text-white hover:bg-neutral-800 transition-colors shadow-sm">Save Profile</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
