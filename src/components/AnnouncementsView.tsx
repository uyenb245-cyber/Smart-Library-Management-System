import React, { useState, useMemo } from "react";
import { 
  Megaphone, Plus, Trash2, Edit, AlertCircle, Calendar, CheckSquare, 
  Eye, UserCheck, XCircle, Sparkles 
} from "lucide-react";
import { db } from "../services/db";
import { Announcement, Role } from "../types";

interface AnnouncementsViewProps {
  userRole: Role;
}

export default function AnnouncementsView({ userRole }: AnnouncementsViewProps) {
  const [trigger, setTrigger] = useState(0);
  const [filterPriority, setFilterPriority] = useState<"all" | "low" | "medium" | "high">("all");

  const [showAddModal, setShowAddModal] = useState(false);
  const [addForm, setAddForm] = useState({
    title: "", content: "", priority: "medium" as "low" | "medium" | "high"
  });

  const announcementsList = useMemo(() => {
    return db.getAnnouncements();
  }, [trigger]);

  const filteredAnnouncements = useMemo(() => {
    return announcementsList.filter(a => {
      return filterPriority === "all" || a.priority === filterPriority;
    });
  }, [announcementsList, filterPriority]);

  const isLibrarian = userRole === Role.librarian;

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addForm.title || !addForm.content) {
      alert("Missing announcement parameters.");
      return;
    }

    db.addAnnouncement(addForm.title.trim(), addForm.content.trim(), addForm.priority);
    setShowAddModal(false);
    setAddForm({ title: "", content: "", priority: "medium" });
    setTrigger(t => t + 1);
  };

  const handleDelete = (id: string) => {
    if (confirm("Permanently erase selected announcement from all user feeds?")) {
      db.deleteAnnouncement(id);
      setTrigger(t => t + 1);
    }
  };

  return (
    <div className="space-y-6 text-left" id="announcements-console">
      {/* Page header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-neutral-900 md:text-3xl">Lobby Announcements</h1>
          <p className="text-xs text-neutral-500 mt-1">Institutional memos, schedule coordinates, and platform policy bulletin broadcasts.</p>
        </div>
        {isLibrarian && (
          <button 
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-black hover:bg-neutral-800 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors self-start sm:self-auto cursor-pointer"
          >
            <Megaphone className="h-4 w-4" /> Create Broadcast
          </button>
        )}
      </div>

      {/* Toggles */}
      <div className="flex gap-2 border-b border-neutral-200 pb-3 mb-4">
        {[
          { id: "all", label: "All Announcements" },
          { id: "high", label: "Urgent (High)" },
          { id: "medium", label: "Operational (Medium)" },
          { id: "low", label: "General News (Low)" }
        ].map(opt => (
          <button
            key={opt.id}
            onClick={() => setFilterPriority(opt.id as any)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold tracking-tight transition-colors cursor-pointer ${
              filterPriority === opt.id 
                ? "bg-black text-white" 
                : "text-neutral-500 hover:bg-neutral-100"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Main Bulletins Grid List */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {filteredAnnouncements.length === 0 ? (
          <div className="col-span-full py-16 text-center text-xs text-neutral-400 font-medium font-mono">No active bulletin reports match selections. Check back later.</div>
        ) : (
          filteredAnnouncements.map(ann => (
            <div key={ann.id} className={`bg-white border rounded-xl p-5 shadow-xs flex flex-col justify-between hover:border-neutral-300 transition-all text-left relative ${
              ann.priority === "high" 
                ? "border-red-100 bg-red-25/55" 
                : ann.priority === "medium"
                  ? "border-amber-150 bg-amber-25/55"
                  : "border-neutral-200"
            }`}>
              {isLibrarian && (
                <button 
                  onClick={() => handleDelete(ann.id)}
                  title="Remove Announcement"
                  className="absolute top-4 right-4 text-neutral-450 hover:text-red-600 p-1 rounded-md hover:bg-neutral-100 transition-colors cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}

              <div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className={`px-2 py-0.2 rounded text-[8px] font-mono leading-none uppercase font-bold tracking-wider ${
                    ann.priority === "high" ? "bg-red-200 text-red-800" :
                    ann.priority === "medium" ? "bg-amber-100 text-amber-800" : "bg-neutral-100 text-neutral-600"
                  }`}>{ann.priority} Priority</span>
                  <span className="text-[10px] text-neutral-400 font-mono flex items-center gap-1">
                    <Calendar className="h-3 w-3" /> {new Date(ann.createdAt).toLocaleDateString()}
                  </span>
                </div>

                <h3 className="font-display font-bold text-sm text-neutral-900 mt-4 leading-tight">{ann.title}</h3>
                <p className="text-xs text-neutral-600 mt-2.5 leading-relaxed whitespace-pre-line">{ann.content}</p>
              </div>

              <div className="mt-8 pt-3 border-t border-neutral-100 flex items-center justify-between text-[10px] font-mono text-neutral-400">
                <span>By: {ann.authorName}</span>
                <span className="text-emerald-600 flex items-center gap-0.5"><UserCheck className="h-3.5 w-3.5" /> Desk Sign</span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* DEDICATED ANNOUNCEMENT CREATOR MODAL */}
      {showAddModal && isLibrarian && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl border border-neutral-200 w-full max-w-md overflow-hidden shadow-2xl animate-in zoom-in-95 leading-normal">
            <div className="px-5 py-4 bg-neutral-900 text-white flex items-center justify-between">
              <h3 className="text-sm font-bold font-display">Create Bulletin Broadcast</h3>
              <button onClick={() => setShowAddModal(false)} className="text-neutral-400 hover:text-white"><XCircle className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleCreateSubmit} className="p-5 space-y-4">
              <div>
                <label className="text-[10px] font-mono font-semibold text-neutral-400 block mb-1">BULLETIN TITLE *</label>
                <input required type="text" value={addForm.title} onChange={e => setAddForm({...addForm, title: e.target.value})} className="w-full text-xs border border-neutral-300 rounded-lg p-2.5 outline-none focus:border-black" placeholder="e.g. Library extended operating cycles" />
              </div>
              <div>
                <label className="text-[10px] font-mono font-semibold text-neutral-400 block mb-1">PRIORITY PRIORITY LEVEL *</label>
                <select value={addForm.priority} onChange={e => setAddForm({...addForm, priority: e.target.value as any})} className="w-full text-xs border border-neutral-300 rounded-lg p-2.5 bg-white outline-none">
                  <option value="low font-sans">Low Priority (General events)</option>
                  <option value="medium font-sans">Medium Priority (Standard schedules)</option>
                  <option value="high font-sans">High Priority (Urgent notices)</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] font-mono font-semibold text-neutral-400 block mb-1">MEMO CONTENT *</label>
                <textarea required rows={4} value={addForm.content} onChange={e => setAddForm({...addForm, content: e.target.value})} className="w-full text-xs border border-neutral-300 rounded-lg p-2.5 outline-none focus:border-black" placeholder="Enter bulletin memo contents here..." />
              </div>
              <div className="flex justify-end gap-2 pt-4 border-t border-neutral-150">
                <button type="type" onClick={() => setShowAddModal(false)} className="px-4 py-2 text-xs font-semibold rounded-lg hover:bg-neutral-100 text-neutral-600 transition-colors">Cancel</button>
                <button type="submit" className="px-5 py-2 text-xs font-semibold rounded-lg bg-black text-white hover:bg-neutral-800 transition-colors shadow-sm">Publish Bulletin</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
