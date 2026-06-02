import React, { useState, useMemo } from "react";
import { 
  Plus, Edit2, Trash2, Search, Filter, ArrowUpDown, ChevronLeft, ChevronRight, 
  MapPin, Clipboard, CheckCircle2, AlertTriangle, Layers, BookOpen, XCircle,
  Tag, FolderPlus
} from "lucide-react";
import { db } from "../services/db";
import { Book, Role } from "../types";

export default function BookManagement() {
  const [trigger, setTrigger] = useState(0);

  // Sub-tabs switcher state
  const [activeSubTab, setActiveSubTab] = useState<"inventory" | "categories">("inventory");

  // Track manual/custom categories
  const [customCategories, setCustomCategories] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("slms_custom_categories") || "[]");
    } catch (e) {
      return [];
    }
  });

  // Adding category states
  const [newCatName, setNewCatName] = useState("");
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [editingCategoryValue, setEditingCategoryValue] = useState("");

  // States
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [floorPlan, setFloorPlan] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All"); // All, in_stock, out_of_stock
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Sorting
  const [sortBy, setSortBy] = useState<keyof Book>("title");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");

  // Edit book state modal
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  
  // Create book modal Toggle
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Create form state
  const [createForm, setCreateForm] = useState({
    title: "", author: "", isbn: "", description: "", category: "Computer Science",
    quantity: 3, floor: "1F", row: "Row-A", positionCode: "Shelf-1A"
  });

  // Fetch current books
  const booksList = useMemo(() => {
    return db.getBooks();
  }, [trigger]);

  // Derive unique select categories & floors
  const selectCategories = useMemo(() => {
    const list = new Set(booksList.map(b => b.category));
    customCategories.forEach(c => list.add(c));
    return ["All", ...Array.from(list)];
  }, [booksList, customCategories]);

  const selectFloors = ["All", "1F", "2F", "3F", "4F", "5F"];

  // Handle Sort Toggle
  const handleSort = (field: keyof Book) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortBy(field);
      setSortOrder("asc");
    }
    setCurrentPage(1);
  };

  // Filter Book logs
  const filteredBooks = useMemo(() => {
    return booksList
      .filter(b => {
        const matchesSearch = b.title.toLowerCase().includes(search.toLowerCase()) || 
                              b.author.toLowerCase().includes(search.toLowerCase()) ||
                              b.isbn.includes(search);
        const matchesCategory = category === "All" || b.category === category;
        const matchesFloor = floorPlan === "All" || b.floor.toUpperCase() === floorPlan.toUpperCase();
        
        let matchesStatus = true;
        if (statusFilter === "in_stock") matchesStatus = b.availableQuantity > 0;
        if (statusFilter === "out_of_stock") matchesStatus = b.availableQuantity === 0;

        return matchesSearch && matchesCategory && matchesFloor && matchesStatus;
      })
      .sort((a,b) => {
        let valA = a[sortBy];
        let valB = b[sortBy];

        if (typeof valA === "string" && typeof valB === "string") {
          return sortOrder === "asc" 
            ? valA.localeCompare(valB) 
            : valB.localeCompare(valA);
        } else if (typeof valA === "number" && typeof valB === "number") {
          return sortOrder === "asc" ? valA - valB : valB - valA;
        }
        return 0;
      });
  }, [booksList, search, category, floorPlan, statusFilter, sortBy, sortOrder]);

  // Pagination totals
  const totalPages = Math.max(1, Math.ceil(filteredBooks.length / itemsPerPage));
  const paginatedBooks = useMemo(() => {
    const startIdx = (currentPage - 1) * itemsPerPage;
    return filteredBooks.slice(startIdx, startIdx + itemsPerPage);
  }, [filteredBooks, currentPage]);

  const handlePageChange = (direction: "prev" | "next") => {
    if (direction === "prev" && currentPage > 1) {
      setCurrentPage(c => c - 1);
    }
    if (direction === "next" && currentPage < totalPages) {
      setCurrentPage(c => c + 1);
    }
  };

  // CRUD actions
  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.title || !createForm.author || !createForm.isbn) {
      alert("Missing basic book text entries.");
      return;
    }
    db.addBook({
      title: createForm.title.trim(),
      author: createForm.author.trim(),
      isbn: createForm.isbn.trim(),
      description: createForm.description.trim() || `Study volume targeting ${createForm.category} concepts.`,
      category: createForm.category,
      quantity: Number(createForm.quantity),
      availableQuantity: Number(createForm.quantity),
      coverImage: "", // auto loads Unsplash cover
      floor: createForm.floor.trim(),
      row: createForm.row.trim(),
      positionCode: createForm.positionCode.trim(),
      shelfLocation: `${createForm.floor} // ${createForm.row} // ${createForm.positionCode}`
    });
    setShowCreateModal(false);
    setCreateForm({
      title: "", author: "", isbn: "", description: "", category: "Science Fiction",
      quantity: 3, floor: "1F", row: "Row-A", positionCode: "Shelf-1A"
    });
    setTrigger(t => t + 1);
  };

  const handleEditSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBook) return;
    
    db.updateBook(editingBook.id, {
      title: editingBook.title.trim(),
      author: editingBook.author.trim(),
      isbn: editingBook.isbn.trim(),
      description: editingBook.description.trim(),
      category: editingBook.category,
      quantity: Number(editingBook.quantity),
      floor: editingBook.floor,
      row: editingBook.row,
      positionCode: editingBook.positionCode,
      shelfLocation: `${editingBook.floor} // ${editingBook.row} // ${editingBook.positionCode}`
    });
    setEditingBook(null);
    setTrigger(t => t + 1);
  };

  const handleDelete = (bookId: string) => {
    const b = booksList.find(x => x.id === bookId);
    if (!b) return;
    if (confirm(`Are you sure you want to delete "${b.title}"? This will erase all history coordinates.`)) {
      db.deleteBook(bookId);
      setTrigger(t => t + 1);
    }
  };

  // --- CATEGORY CRUD CONTROLS ---
  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) {
      alert("Please specify a category name.");
      return;
    }
    const clean = newCatName.trim();
    if (selectCategories.map(c => c.toLowerCase()).includes(clean.toLowerCase())) {
      alert("That category already exists.");
      return;
    }

    const nextCustom = [...customCategories, clean];
    setCustomCategories(nextCustom);
    localStorage.setItem("slms_custom_categories", JSON.stringify(nextCustom));
    setNewCatName("");
    setTrigger(t => t + 1);

    db.logActivity(
      "user-lib-1",
      "Sarah Jenkins",
      Role.librarian,
      "Create Category",
      `Created custom category subject: "${clean}"`
    );
  };

  const handleRenameCategoryAction = (oldName: string) => {
    if (!editingCategoryValue.trim()) {
      alert("Category name cannot be empty.");
      return;
    }
    const clean = editingCategoryValue.trim();
    if (clean.toLowerCase() === oldName.toLowerCase()) {
      setEditingCategory(null);
      return;
    }

    // 1. Rename books
    const books = db.getBooks();
    let counter = 0;
    const updatedBooks = books.map(b => {
      if (b.category === oldName) {
        counter++;
        return { ...b, category: clean };
      }
      return b;
    });
    db.saveBooks(updatedBooks);

    // 2. Rename custom set
    const nextCustom = customCategories.map(c => c === oldName ? clean : c);
    setCustomCategories(nextCustom);
    localStorage.setItem("slms_custom_categories", JSON.stringify(nextCustom));

    setEditingCategory(null);
    setEditingCategoryValue("");
    setTrigger(t => t + 1);

    db.logActivity(
      "user-lib-1",
      "Sarah Jenkins",
      Role.librarian,
      "Rename Category",
      `Renamed book category "${oldName}" to "${clean}" (affecting ${counter} book titles)`
    );
  };

  const handleDeleteCategoryAction = (catName: string) => {
    const books = db.getBooks();
    const affected = books.filter(b => b.category === catName);

    if (affected.length > 0) {
      if (!confirm(`There are currently ${affected.length} books registered in the "${catName}" category. Reassign them automatically to "General Reference" and proceed?`)) {
        return;
      }
      const updatedBooks = books.map(b => {
        if (b.category === catName) {
          return { ...b, category: "General Reference" };
        }
        return b;
      });
      db.saveBooks(updatedBooks);
    }

    const nextCustom = customCategories.filter(c => c !== catName);
    setCustomCategories(nextCustom);
    localStorage.setItem("slms_custom_categories", JSON.stringify(nextCustom));
    setTrigger(t => t + 1);

    db.logActivity(
      "user-lib-1",
      "Sarah Jenkins",
      Role.librarian,
      "Delete Category",
      `Removed category subject "${catName}" and reassigned any active books`
    );
  };

  // Derive categories metrics
  const categoriesStats = useMemo(() => {
    const list = new Set(booksList.map(b => b.category));
    customCategories.forEach(c => list.add(c));
    const allCats = Array.from(list);
    const borrows = db.getBorrows();

    return allCats.map(cat => {
      const catBooks = booksList.filter(b => b.category === cat);
      const uniqueTitlesCount = catBooks.length;
      const stockLevel = catBooks.reduce((sum, b) => sum + b.quantity, 0);
      const availableLevel = catBooks.reduce((sum, b) => sum + b.availableQuantity, 0);
      const checkedOutCount = stockLevel - availableLevel;

      const catBookIds = new Set(catBooks.map(b => b.id));
      const borrowRate = borrows.filter(r => catBookIds.has(r.bookId)).length;

      return {
        name: cat,
        titles: uniqueTitlesCount,
        stock: stockLevel,
        activeLends: checkedOutCount,
        usage: borrowRate
      };
    });
  }, [booksList, customCategories, trigger]);

  // Aggregate global category counts
  const totalCategoriesCount = categoriesStats.length;
  const mostPopularCategory = useMemo(() => {
    if (categoriesStats.length === 0) return "N/A";
    const sorted = [...categoriesStats].sort((a, b) => b.usage - a.usage);
    return sorted[0]?.name || "N/A";
  }, [categoriesStats]);

  const totalOutstandingLends = useMemo(() => {
    return categoriesStats.reduce((sum, c) => sum + c.activeLends, 0);
  }, [categoriesStats]);

  return (
    <div className="space-y-6 text-left" id="book-management">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-neutral-900 md:text-3xl">Comprehensive Catalog System</h1>
          <p className="text-xs text-neutral-500 mt-0.5">Control book inventories, coordinate subjects, and edit individual copies.</p>
        </div>
        <button 
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-black hover:bg-neutral-800 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-all cursor-pointer self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" /> Add Academic Book
        </button>
      </div>

      {/* Sub-tab selection menu */}
      <div className="flex border-b border-neutral-100 gap-1 pb-px">
        <button
          onClick={() => setActiveSubTab("inventory")}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
            activeSubTab === "inventory"
              ? "border-indigo-600 text-indigo-600 bg-indigo-50/10"
              : "border-transparent text-neutral-500 hover:text-neutral-800"
          }`}
        >
          <BookOpen className="h-3.5 w-3.5" /> Book Inventory
        </button>
        <button
          onClick={() => setActiveSubTab("categories")}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
            activeSubTab === "categories"
              ? "border-indigo-600 text-indigo-600 bg-indigo-50/10"
              : "border-transparent text-neutral-500 hover:text-neutral-800"
          }`}
        >
          <Tag className="h-3.5 w-3.5" /> Category Management
        </button>
      </div>

      {activeSubTab === "inventory" ? (
        <>
          {/* Filter and search action bar */}
          <div className="bg-white border border-neutral-200 rounded-xl p-4 shadow-xs">
            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-5">
              {/* Query String */}
              <div className="relative md:col-span-2">
                <Search className="absolute left-3 top-3 h-3.5 w-3.5 text-neutral-400" />
                <input 
                  type="text" 
                  value={search}
                  onChange={e => { setSearch(e.target.value); setCurrentPage(1); }}
                  placeholder="Search Title, Author, or ISBN barcode..."
                  className="pl-9 pr-3 py-2 border border-neutral-300 rounded-lg text-xs bg-neutral-50 w-full outline-none focus:bg-white"
                />
              </div>

              {/* Category SELECT */}
              <div>
                <select 
                  value={category}
                  onChange={e => { setCategory(e.target.value); setCurrentPage(1); }}
                  className="border border-neutral-300 rounded-lg text-xs py-2 px-3 bg-white w-full outline-none"
                >
                  <option value="All">All Categories</option>
                  {selectCategories.filter(c => c !== "All").map((c, i) => (
                    <option key={i} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              {/* Floor Plan SELECT */}
              <div>
                <select 
                  value={floorPlan}
                  onChange={e => { setFloorPlan(e.target.value); setCurrentPage(1); }}
                  className="border border-neutral-300 rounded-lg text-xs py-2 px-3 bg-white w-full outline-none"
                >
                  <option disabled>Building Floor</option>
                  {selectFloors.map((fl, i) => (
                    <option key={i} value={fl}>{fl === "All" ? "All Floors" : fl}</option>
                  ))}
                </select>
              </div>

              {/* Stock state filter */}
              <div>
                <select 
                  value={statusFilter}
                  onChange={e => { setStatusFilter(e.target.value); setCurrentPage(1); }}
                  className="border border-neutral-300 rounded-lg text-xs py-2 px-3 bg-white w-full outline-none"
                >
                  <option value="All">All Stock Levels</option>
                  <option value="in_stock">In Stock (&gt;0)</option>
                  <option value="out_of_stock">Depleted (0)</option>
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
                    <th onClick={() => handleSort("title")} className="py-3 px-4 cursor-pointer hover:bg-neutral-100 select-none">
                      Title & Author <ArrowUpDown className="h-3 w-3 inline ml-1" />
                    </th>
                    <th onClick={() => handleSort("isbn")} className="py-3 px-4 cursor-pointer hover:bg-neutral-100 select-none">
                      ISBN <ArrowUpDown className="h-3 w-3 inline ml-1" />
                    </th>
                    <th onClick={() => handleSort("category")} className="py-3 px-4 cursor-pointer hover:bg-neutral-100 select-none">
                      Subject Category <ArrowUpDown className="h-3 w-3 inline ml-1" />
                    </th>
                    <th className="py-3 px-4 text-center">Spacial Coordinates (Floor // Row // Shelf)</th>
                    <th onClick={() => handleSort("quantity")} className="py-3 px-4 text-center cursor-pointer hover:bg-neutral-100 select-none">
                      Capacity <ArrowUpDown className="h-3 w-3 inline ml-1" />
                    </th>
                    <th className="py-3 px-4 text-center">Active Dues</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {paginatedBooks.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-neutral-400 font-medium">No matching books found in active database inventory.</td>
                    </tr>
                  ) : (
                    paginatedBooks.map(bk => {
                      const outCount = bk.quantity - bk.availableQuantity;
                      
                      return (
                        <tr key={bk.id} className="hover:bg-neutral-50/50 transition-colors">
                          <td className="py-3.5 px-4">
                            <div className="flex gap-3 items-center">
                              <img src={bk.coverImage} className="h-10 w-7 rounded object-cover shadow-xs mr-1 bg-neutral-100 shrink-0" referrerPolicy="no-referrer" />
                              <div className="min-w-0">
                                <h4 className="font-semibold text-neutral-800 truncate max-w-[200px]" title={bk.title}>{bk.title}</h4>
                                <p className="text-neutral-500 text-[11px]">by {bk.author}</p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 font-mono text-neutral-600 text-[11px]">{bk.isbn}</td>
                          <td className="py-3.5 px-4">
                            <span className="bg-neutral-100 text-neutral-700 rounded px-2 py-0.5 font-sans font-medium text-[10px]">
                              {bk.category}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <div className="inline-flex items-center gap-1.5 bg-blue-50 border border-blue-100 px-2.5 py-1 rounded text-[11px] text-blue-700 font-medium font-mono">
                              <MapPin className="h-3 w-3" />
                              <span>{bk.shelfLocation}</span>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-center font-mono font-medium">
                            <span className="text-neutral-900">{bk.quantity} total</span>
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            {bk.availableQuantity === 0 ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-red-50 text-red-700 text-[10px] font-semibold px-2 py-0.5 border border-red-200">
                                <AlertTriangle className="h-3 w-3" /> Out of stock ({outCount} checkouts)
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-800 text-[10px] font-semibold px-2 py-0.5 border border-emerald-200">
                                <CheckCircle2 className="h-3 w-3" /> {bk.availableQuantity} available
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button 
                                onClick={() => setEditingBook(bk)}
                                className="p-1.5 rounded text-neutral-500 hover:text-black hover:bg-neutral-100 border border-neutral-200 cursor-pointer"
                                title="Edit book metadata"
                              >
                                <Edit2 className="h-3.5 w-3.5" />
                              </button>
                              <button 
                                onClick={() => handleDelete(bk.id)}
                                className="p-1.5 rounded text-neutral-400 hover:text-red-600 hover:bg-red-50 border border-neutral-200 cursor-pointer"
                                title="Delete volume record"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            <div className="px-6 py-4 border-t border-neutral-200 bg-neutral-50/55 flex items-center justify-between text-xs text-neutral-500 font-mono">
              <span>Displaying <b>{paginatedBooks.length}</b> of <b>{filteredBooks.length}</b> volumes cataloged.</span>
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
        </>
      ) : (
        <div className="space-y-6">
          {/* Quick Metrics */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="bg-white border border-neutral-200 rounded-xl p-4 shadow-xs">
              <span className="text-[10px] font-mono text-neutral-450 uppercase block">Total Subject Categories</span>
              <span className="text-2xl font-bold text-neutral-900 leading-none block mt-1">{totalCategoriesCount}</span>
            </div>
            <div className="bg-white border border-neutral-200 rounded-xl p-4 shadow-xs">
              <span className="text-[10px] font-mono text-neutral-450 uppercase block">Most Borrowed Category</span>
              <span className="text-2xl font-bold text-indigo-600 leading-none block mt-1 truncate" title={mostPopularCategory}>{mostPopularCategory}</span>
            </div>
            <div className="bg-white border border-neutral-200 rounded-xl p-4 shadow-xs">
              <span className="text-[10px] font-mono text-neutral-450 uppercase block">Under Outward Loan</span>
              <span className="text-2xl font-bold text-amber-600 leading-none block mt-1">{totalOutstandingLends} books</span>
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-3 items-start">
            {/* Creation Form */}
            <div className="bg-white border border-neutral-200 rounded-xl p-4 shadow-xs">
              <h3 className="text-xs font-bold font-display text-neutral-900 mb-1 flex items-center gap-1.5">
                <FolderPlus className="h-4 w-4 text-indigo-500" />
                Register New Subject
              </h3>
              <p className="text-[10px] text-neutral-400 mb-4 leading-relaxed">Establish a new subject classification system. Once created, books can be mapped to it directly.</p>
              
              <form onSubmit={handleCreateCategory} className="space-y-3">
                <div>
                  <label className="text-[9px] font-mono font-semibold text-neutral-450 block mb-1 uppercase">Subject Classification Label</label>
                  <input
                    type="text"
                    required
                    value={newCatName}
                    onChange={e => setNewCatName(e.target.value)}
                    placeholder="e.g. Cognitive Neurology"
                    className="w-full text-xs border border-neutral-300 rounded-lg p-2 outline-none focus:border-black"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full text-center text-xs font-semibold py-2 bg-black text-white hover:bg-neutral-800 rounded-lg transition-all"
                >
                  Create Category Class
                </button>
              </form>
            </div>

            {/* Statistics Table */}
            <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden shadow-xs md:col-span-2">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-neutral-200 text-neutral-400 font-mono text-[9px] uppercase bg-neutral-50/50">
                      <th className="py-2.5 px-4">Subject Category</th>
                      <th className="py-2.5 px-4 text-center">Titles cataloged</th>
                      <th className="py-2.5 px-4 text-center">copies in stock</th>
                      <th className="py-2.5 px-4 text-center">active lends</th>
                      <th className="py-2.5 px-4 text-center">cumulative use</th>
                      <th className="py-2.5 px-4 text-right">actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {categoriesStats.map((stat, i) => {
                      const isEditingThis = editingCategory === stat.name;

                      return (
                        <tr key={i} className="hover:bg-neutral-50/30 transition-colors">
                          <td className="py-3 px-4">
                            {isEditingThis ? (
                              <div className="flex items-center gap-1">
                                <input
                                  type="text"
                                  value={editingCategoryValue}
                                  onChange={e => setEditingCategoryValue(e.target.value)}
                                  className="text-xs border border-neutral-300 rounded px-2 py-1 max-w-[150px] outline-none"
                                  autoFocus
                                />
                                <button
                                  onClick={() => handleRenameCategoryAction(stat.name)}
                                  className="bg-indigo-600 text-white rounded px-2 py-1 text-[10px] font-semibold"
                                >
                                  Save
                                </button>
                                <button
                                  onClick={() => setEditingCategory(null)}
                                  className="text-neutral-400 hover:text-black hover:bg-neutral-150 px-2 py-1 rounded text-[10px]"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <span className="font-semibold text-neutral-800 leading-none">{stat.name}</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-center text-neutral-500 font-mono">{stat.titles}</td>
                          <td className="py-3 px-4 text-center text-neutral-500 font-mono">{stat.stock}</td>
                          <td className="py-3 px-4 text-center font-mono font-medium">
                            {stat.activeLends > 0 ? (
                              <span className="text-amber-600 font-bold">{stat.activeLends} items</span>
                            ) : (
                              <span className="text-neutral-400">-</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-center font-mono">
                            <span className="bg-indigo-50 border border-indigo-100 text-indigo-700 px-2 py-0.5 rounded text-[10px] font-bold">
                              {stat.usage} transactions
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => {
                                  setEditingCategory(stat.name);
                                  setEditingCategoryValue(stat.name);
                                }}
                                disabled={isEditingThis}
                                className="p-1 rounded text-neutral-500 hover:text-black hover:bg-neutral-100 disabled:opacity-40"
                                title="Rename Category"
                              >
                                <Edit2 className="h-3 w-3" />
                              </button>
                              <button
                                onClick={() => handleDeleteCategoryAction(stat.name)}
                                className="p-1 rounded text-neutral-400 hover:text-red-600 hover:bg-red-50"
                                title="Delete Category"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CREATE BOOK POPUP MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl border border-neutral-200 w-full max-w-lg overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="px-5 py-4 bg-neutral-900 text-white flex items-center justify-between">
              <h3 className="text-sm font-bold font-display">Add Academic Book</h3>
              <button onClick={() => setShowCreateModal(false)} className="text-neutral-400 hover:text-white"><XCircle className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleCreateSubmit} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3 pb-3">
                <div className="col-span-2">
                  <label className="text-[10px] font-mono font-semibold text-neutral-400 block mb-1">BOOK TITLE *</label>
                  <input required type="text" value={createForm.title} onChange={e => setCreateForm({...createForm, title: e.target.value})} className="w-full text-xs border border-neutral-300 rounded-lg p-2.5 outline-none focus:border-black" placeholder="e.g. Principia Mathematica" />
                </div>
                <div>
                  <label className="text-[10px] font-mono font-semibold text-neutral-400 block mb-1">AUTHOR *</label>
                  <input required type="text" value={createForm.author} onChange={e => setCreateForm({...createForm, author: e.target.value})} className="w-full text-xs border border-neutral-300 rounded-lg p-2.5 outline-none focus:border-black" placeholder="e.g. Isaac Newton" />
                </div>
                <div>
                  <label className="text-[10px] font-mono font-semibold text-neutral-400 block mb-1">ISBN BARCODE *</label>
                  <input required type="text" value={createForm.isbn} onChange={e => setCreateForm({...createForm, isbn: e.target.value})} className="w-full text-xs border border-neutral-300 rounded-lg p-2.5 outline-none focus:border-black" placeholder="e.g. 978-3-16" />
                </div>
                <div>
                  <label className="text-[10px] font-mono font-semibold text-neutral-400 block mb-1">CATEGORY SUBJECT *</label>
                  <select value={createForm.category} onChange={e => setCreateForm({...createForm, category: e.target.value})} className="w-full text-xs border border-neutral-300 rounded-lg p-2.5 bg-white outline-none">
                    {selectCategories.filter(c => c !== "All").map((c, i) => (
                      <option key={i} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-mono font-semibold text-neutral-400 block mb-1">TOTAL QUANTITY *</label>
                  <input required type="number" min={1} value={createForm.quantity} onChange={e => setCreateForm({...createForm, quantity: Number(e.target.value)})} className="w-full text-xs border border-neutral-300 rounded-lg p-2.5 outline-none focus:border-black" />
                </div>
                
                <div className="col-span-2 border-t pt-2.5 mt-2">
                  <span className="text-[10px] font-mono font-semibold text-neutral-450 uppercase block">Spatial coordinate shelves</span>
                </div>
                <div>
                  <label className="text-[10px] font-mono font-semibold text-neutral-400 block mb-1">BUILDING FLOOR *</label>
                  <input required type="text" value={createForm.floor} onChange={e => setCreateForm({...createForm, floor: e.target.value})} className="w-full text-xs border border-neutral-300 rounded-lg p-2.5 outline-none" placeholder="e.g. 3F" />
                </div>
                <div>
                  <label className="text-[10px] font-mono font-semibold text-neutral-400 block mb-1">AISLE ROW *</label>
                  <input required type="text" value={createForm.row} onChange={e => setCreateForm({...createForm, row: e.target.value})} className="w-full text-xs border border-neutral-300 rounded-lg p-2.5 outline-none" placeholder="e.g. Row-G" />
                </div>
                <div className="col-span-2">
                  <label className="text-[10px] font-mono font-semibold text-neutral-400 block mb-1">SHELF COORDINATE *</label>
                  <input required type="text" value={createForm.positionCode} onChange={e => setCreateForm({...createForm, positionCode: e.target.value})} className="w-full text-xs border border-neutral-300 rounded-lg p-2.5 outline-none" placeholder="e.g. Shelf-4B" />
                </div>
                <div className="col-span-2">
                  <label className="text-[10px] font-mono font-semibold text-neutral-400 block mb-1">BOOK STUDY SUMMARY</label>
                  <textarea rows={2} value={createForm.description} onChange={e => setCreateForm({...createForm, description: e.target.value})} className="w-full text-xs border border-neutral-300 rounded-lg p-2.5 outline-none focus:border-black" placeholder="A brief scholarly index summary..."></textarea>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-4 border-t border-neutral-150">
                <button type="button" onClick={() => setShowCreateModal(false)} className="px-4 py-2 text-xs font-semibold rounded-lg hover:bg-neutral-100 text-neutral-600 transition-colors">Cancel</button>
                <button type="submit" className="px-5 py-2 text-xs font-semibold rounded-lg bg-black text-white hover:bg-neutral-800 transition-colors shadow-sm">Save Book</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT BOOK POPUP MODAL */}
      {editingBook && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl border border-neutral-200 w-full max-w-lg overflow-hidden shadow-2xl animate-in flip-in-x-95">
            <div className="px-5 py-4 bg-neutral-900 text-white flex items-center justify-between">
              <h3 className="text-sm font-bold font-display">Edit Book Coordinate</h3>
              <button onClick={() => setEditingBook(null)} className="text-neutral-400 hover:text-white"><XCircle className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleEditSave} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3 pb-3">
                <div className="col-span-2">
                  <label className="text-[10px] font-mono font-semibold text-neutral-400 block mb-1">BOOK TITLE *</label>
                  <input required type="text" value={editingBook.title} onChange={e => setEditingBook({...editingBook, title: e.target.value})} className="w-full text-xs border border-neutral-300 rounded-lg p-2.5 outline-none focus:border-black" />
                </div>
                <div>
                  <label className="text-[10px] font-mono font-semibold text-neutral-400 block mb-1">AUTHOR *</label>
                  <input required type="text" value={editingBook.author} onChange={e => setEditingBook({...editingBook, author: e.target.value})} className="w-full text-xs border border-neutral-300 rounded-lg p-2.5 outline-none" />
                </div>
                <div>
                  <label className="text-[10px] font-mono font-semibold text-neutral-400 block mb-1">ISBN BARCODE *</label>
                  <input required type="text" value={editingBook.isbn} onChange={e => setEditingBook({...editingBook, isbn: e.target.value})} className="w-full text-xs border border-neutral-300 rounded-lg p-2.5 outline-none font-mono" />
                </div>
                <div>
                  <label className="text-[10px] font-mono font-semibold text-neutral-400 block mb-1">CATEGORY SUBJECT *</label>
                  <select value={editingBook.category} onChange={e => setEditingBook({...editingBook, category: e.target.value})} className="w-full text-xs border border-neutral-300 rounded-lg p-2.5 bg-white outline-none">
                    {selectCategories.filter(c => c !== "All").map((c, i) => (
                      <option key={i} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-mono font-semibold text-neutral-400 block mb-1">CAPACITY STACK *</label>
                  <input required type="number" min={1} value={editingBook.quantity} onChange={e => setEditingBook({...editingBook, quantity: Number(e.target.value)})} className="w-full text-xs border border-neutral-300 rounded-lg p-2.5 outline-none" />
                </div>

                <div className="col-span-2 border-t pt-2.5 mt-2">
                  <span className="text-[10px] font-mono font-semibold text-neutral-450 uppercase block">Shelf Coordinate indices</span>
                </div>
                <div>
                  <label className="text-[10px] font-mono font-semibold text-neutral-400 block mb-1">FLOOR LEVEL *</label>
                  <input required type="text" value={editingBook.floor} onChange={e => setEditingBook({...editingBook, floor: e.target.value})} className="w-full text-xs border border-neutral-300 rounded-lg p-2.5 outline-none" />
                </div>
                <div>
                  <label className="text-[10px] font-mono font-semibold text-neutral-400 block mb-1">AISLE ROW *</label>
                  <input required type="text" value={editingBook.row} onChange={e => setEditingBook({...editingBook, row: e.target.value})} className="w-full text-xs border border-neutral-300 rounded-lg p-2.5 outline-none" />
                </div>
                <div className="col-span-2">
                  <label className="text-[10px] font-mono font-semibold text-neutral-450 block mb-1">SHELF POSITION *</label>
                  <input required type="text" value={editingBook.positionCode} onChange={e => setEditingBook({...editingBook, positionCode: e.target.value})} className="w-full text-xs border border-neutral-300 rounded-lg p-2.5 outline-none font-mono" />
                </div>
                <div className="col-span-2">
                  <label className="text-[10px] font-mono font-semibold text-neutral-400 block mb-1">BOOK DESCRIPTION</label>
                  <textarea rows={3} value={editingBook.description} onChange={e => setEditingBook({...editingBook, description: e.target.value})} className="w-full text-xs border border-neutral-300 rounded-lg p-2.5 outline-none focus:border-black"></textarea>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-4 border-t border-neutral-150">
                <button type="button" onClick={() => setEditingBook(null)} className="px-4 py-2 text-xs font-semibold rounded-lg hover:bg-neutral-100 text-neutral-600 transition-colors">Cancel</button>
                <button type="submit" className="px-5 py-2 text-xs font-semibold rounded-lg bg-black text-white hover:bg-neutral-800 transition-colors shadow-sm">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
