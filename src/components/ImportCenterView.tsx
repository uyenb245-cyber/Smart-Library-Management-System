import React, { useState } from "react";
import { 
  FileSpreadsheet, Upload, AlertCircle, CheckCircle2, 
  PlayCircle, Eye, Info, FileText
} from "lucide-react";
import { db } from "../services/db";

// In-app lightweight CSV-to-JSON parser
function parseCSV(text: string): Record<string, string>[] {
  const lines: string[] = [];
  let currentLine = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if ((char === '\n' || char === '\r') && !inQuotes) {
      if (currentLine.trim()) {
        lines.push(currentLine);
      }
      currentLine = "";
      if (char === '\r' && text[i + 1] === '\n') {
        i++;
      }
      continue;
    }
    currentLine += char;
  }
  if (currentLine.trim()) {
    lines.push(currentLine);
  }

  if (lines.length === 0) return [];

  const headers = parseCSVLine(lines[0]);
  const results: Record<string, string>[] = [];

  for (let i = 1; i < lines.length; i++) {
    const values = parseCSVLine(lines[i]);
    const obj: Record<string, string> = {};
    headers.forEach((header, index) => {
      const hKey = header.trim();
      obj[hKey] = (values[index] || "").trim();
    });
    results.push(obj);
  }

  return results;
}

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let currentVal = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        currentVal += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(currentVal);
      currentVal = "";
    } else {
      currentVal += char;
    }
  }
  result.push(currentVal);
  return result;
}

export default function ImportCenterView() {
  const [activeType, setActiveType] = useState<"books" | "users" | "borrows">("books");
  const [formatType, setFormatType] = useState<"csv" | "json">("csv");
  const [inputText, setInputText] = useState("");
  const [fileDragOver, setFileDragOver] = useState(false);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [parsedPreview, setParsedPreview] = useState<any[]>([]);
  const [importReport, setImportReport] = useState<{
    processed: boolean; successCount: number; errors: string[];
  } | null>(null);

  // Ready template strings for copy paste testing!
  const templates = {
    books: {
      json: JSON.stringify([
        {
          title: "Clean Architecture Principles",
          author: "Robert C. Martin",
          isbn: "978-0134494166",
          category: "Technology",
          quantity: 5,
          floor: "Floor 2",
          row: "Row 4",
          positionCode: "SO-CLE-1",
          description: "A craftsman's guide to software structure and design."
        },
        {
          title: "Dune Sagas",
          author: "Frank Herbert",
          isbn: "978-0441172719",
          category: "Literature & Fiction",
          quantity: 4,
          floor: "Floor 3",
          row: "Row 5",
          positionCode: "LI-GOT-4",
          description: "Epic sci-fi classic covering desert logistics."
        }
      ], null, 2),
      csv: `Title,Author,CategoryId,Quantity,Image,Description,Floor,Row,Shelf,Position Code
"Advanced Computer Networks and Methodologies","Alfred V. Aho",cat-1,5,https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=400,"Manual exploring key network structures.","Floor 1","Row 4","Shelf B","CO-COM-1"
"Introduction to Database Engines Explained","Jeffrey D. Ullman",cat-1,6,https://images.unsplash.com/photo-1542831371-29b0f74f9713?auto=format&fit=crop&w=400,"Comprehensive database architecture analysis.","Floor 1","Row 5","Shelf C","CO-DAT-2"`
    },
    users: {
      json: JSON.stringify([
        {
          name: "Lilah Vance",
          email: "lilah.v@university.edu",
          phone: "555-0988",
          role: "user"
        },
        {
          name: "Professor Julian Crane",
          email: "julian@university.edu",
          phone: "555-0210",
          role: "librarian"
        }
      ], null, 2),
      csv: `Name,Email,Phone,Role
"Lilah Vance",lilah.v@university.edu,555-0988,user
"Professor Julian Crane",julian@university.edu,555-0210,librarian`
    },
    borrows: {
      json: JSON.stringify([
        {
          bookId: "978-0134494166",
          userId: "user@library.com",
          borrowedAt: new Date().toISOString(),
          dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
          status: "borrowed"
        }
      ], null, 2),
      csv: `BookId,UserId,BorrowedAt,DueDate,Status
978-0134494166,user@library.com,2026-06-01T08:00:00Z,2026-06-15T08:00:00Z,borrowed`
    }
  };

  const handleLoadTemplate = () => {
    setInputText(templates[activeType][formatType]);
    setValidationErrors([]);
    setParsedPreview([]);
    setImportReport(null);
  };

  // Perform client validation on raw parsed rows before writing
  const handleValidate = () => {
    setImportReport(null);
    if (!inputText.trim()) {
      setValidationErrors(["Input workspace is empty. Paste data array or drop a file."]);
      return;
    }

    try {
      let rawArray: any[] = [];
      const hasBrackets = inputText.trim().startsWith("[") || inputText.trim().startsWith("{");

      if (hasBrackets) {
        const parsed = JSON.parse(inputText);
        rawArray = Array.isArray(parsed) ? parsed : [parsed];
      } else {
        // Parse CSV automatically
        const parsedCSV = parseCSV(inputText);
        if (parsedCSV.length === 0) {
          setValidationErrors(["CSV Parsing Error: No rows identified. Check headers sequence."]);
          return;
        }

        // Map CSV headers to lowerCamelCase fields dynamically
        rawArray = parsedCSV.map(row => {
          const obj: any = {};
          // Books mapping
          obj.title = row.Title || row.title || row.Name || row.name;
          obj.author = row.Author || row.author || "";
          obj.isbn = row.Isbn || row.isbn || "";
          obj.category = row.CategoryId || row.category_id || row.Category || row.category || "";
          obj.quantity = row.Quantity || row.quantity || "";
          obj.coverImage = row.Image || row.image || row.coverImage || row.cover_image || "";
          obj.description = row.Description || row.description || "";
          obj.floor = row.Floor || row.floor || "";
          obj.row = row.Row || row.row || "";
          obj.positionCode = row["Position Code"] || row.position_code || row.Shelf || row.shelf || "";

          // Users mapping
          obj.name = row.Name || row.name;
          obj.email = row.Email || row.email;
          obj.phone = row.Phone || row.phone || "";
          obj.role = row.Role || row.role || "user";

          // Borrows mapping
          obj.bookId = row.BookId || row.bookId || row.isbn || row.Isbn;
          obj.userId = row.UserId || row.userId || row.email || row.Email;
          obj.status = row.Status || row.status || "borrowed";

          return obj;
        });
      }

      const errors: string[] = [];
      const currentBooks = db.getBooks();
      const currentUsers = db.getUsers();

      // Validate mapping properties
      if (activeType === "books") {
        rawArray.forEach((b: any, idx: number) => {
          if (!b.title) {
            errors.push(`Row #${idx + 1} Warning: Missing 'title'. Handled but marked invalid.`);
          }
          if (!b.author) {
            errors.push(`Row #${idx + 1} Warning: Missing 'author'. Handled with fallback.`);
          }
          if (b.isbn && currentBooks.some(cb => cb.isbn === b.isbn)) {
            errors.push(`Row #${idx + 1} Alert: Duplicate ISBN "${b.isbn}" registered (Duplicate Detected).`);
          }
          const checkTitle = b.title || "";
          const checkAuthor = b.author || "";
          if (checkTitle && currentBooks.some(cb => cb.title.toLowerCase() === checkTitle.toLowerCase() && cb.author.toLowerCase() === checkAuthor.toLowerCase())) {
            errors.push(`Row #${idx + 1} Warning: Duplicate book Title/Author "${checkTitle}" detected.`);
          }
        });
      }

      if (activeType === "users") {
        rawArray.forEach((u: any, idx: number) => {
          if (!u.name) errors.push(`Row #${idx + 1} Warning: Missing 'name'.`);
          if (!u.email) errors.push(`Row #${idx + 1} Warning: Missing 'email' address.`);
          if (u.email && currentUsers.some(cu => cu.email.toLowerCase() === u.email.toLowerCase())) {
            errors.push(`Row #${idx + 1} Warning: Email "${u.email}" is already registered (Duplicate Detected).`);
          }
        });
      }

      if (activeType === "borrows") {
        rawArray.forEach((r: any, idx: number) => {
          if (!r.bookId) errors.push(`Row #${idx + 1} Warning: Missing 'bookId' target.`);
          if (!r.userId) errors.push(`Row #${idx + 1} Warning: Missing 'userId' target.`);
        });
      }

      setValidationErrors(errors);
      setParsedPreview(rawArray);

    } catch (e: any) {
      setValidationErrors([`Syntax Parsing Error: ${e.message}. Adjust column format values.`]);
    }
  };

  const handleImportSubmit = () => {
    if (parsedPreview.length === 0) {
      alert("Please validate array data before committing.");
      return;
    }

    const booksToImport = activeType === "books" ? parsedPreview : [];
    const usersToImport = activeType === "users" ? parsedPreview : [];
    const borrowsToImport = activeType === "borrows" ? parsedPreview : [];

    const res = db.importDataset(booksToImport, usersToImport, borrowsToImport);
    const totalImported = res.bookCount + res.userCount + res.borrowCount;

    setImportReport({
      processed: true,
      successCount: totalImported,
      errors: res.errors
    });

    alert(`Compilation finished! Saved ${totalImported} records successfully. ${res.errors.length} warn notices reported.`);
    setParsedPreview([]);
    setValidationErrors([]);
    setInputText("");
  };

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setFileDragOver(false);

    const file = e.dataTransfer.files[0];
    if (file) {
      // Auto switch format type based on file extension
      const ext = file.name.split(".").pop()?.toLowerCase();
      if (ext === "json") {
        setFormatType("json");
      } else {
        setFormatType("csv");
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result && typeof event.target.result === "string") {
          setInputText(event.target.result);
          setValidationErrors([]);
          setParsedPreview([]);
          setImportReport(null);
        }
      };
      reader.readAsText(file);
    }
  };

  return (
    <div className="space-y-6 text-left" id="import-center">
      {/* Page Title */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-neutral-900 md:text-3xl flex items-center gap-2">
            <FileSpreadsheet className="h-7 w-7 text-indigo-600" /> Dynamic Resource Import Center
          </h1>
          <p className="text-xs text-neutral-500 mt-1">
            Import catalogs, members, or historical checkouts instantly via raw CSV, XLSX, or JSON. Includes automated relationships and duplicate detectors.
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Form segment */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white border border-neutral-200 rounded-xl p-5 shadow-xs">
            
            {/* Category selection */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-100 pb-3 mb-4">
              <div className="flex gap-1.5">
                {[
                  { id: "books", label: "Catalog Books" },
                  { id: "users", label: "User Profiles" },
                  { id: "borrows", label: "Borrow Logs" }
                ].map(opt => (
                  <button
                    key={opt.id}
                    onClick={() => {
                      setActiveType(opt.id as any);
                      setInputText("");
                      setValidationErrors([]);
                      setParsedPreview([]);
                      setImportReport(null);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold tracking-tight transition-all cursor-pointer ${
                      activeType === opt.id 
                        ? "bg-indigo-600 text-white shadow-xs" 
                        : "text-neutral-500 hover:bg-neutral-100"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {/* Format Selectors */}
              <div className="flex items-center gap-1 bg-neutral-100 p-0.5 rounded-lg border border-neutral-150">
                <button
                  onClick={() => setFormatType("csv")}
                  className={`px-2 py-1 rounded text-[10px] font-mono font-bold transition-all cursor-pointer ${
                    formatType === "csv" ? "bg-white text-indigo-700 shadow-2xs" : "text-neutral-500 hover:text-neutral-800"
                  }`}
                >
                  CSV/XLSX
                </button>
                <button
                  onClick={() => setFormatType("json")}
                  className={`px-2 py-1 rounded text-[10px] font-mono font-bold transition-all cursor-pointer ${
                    formatType === "json" ? "bg-white text-indigo-700 shadow-2xs" : "text-neutral-500 hover:text-neutral-800"
                  }`}
                >
                  JSON
                </button>
              </div>
            </div>

            {/* Drag & Drop File Upload */}
            <div 
              onDragOver={e => { e.preventDefault(); setFileDragOver(true); }}
              onDragLeave={() => setFileDragOver(false)}
              onDrop={handleFileDrop}
              className={`border-2 border-dashed p-6 rounded-xl text-center transition-all relative ${
                fileDragOver 
                  ? "border-indigo-500 bg-indigo-50/20" 
                  : "border-neutral-200 hover:border-neutral-300 bg-neutral-50/50"
              }`}
            >
              <FileSpreadsheet className="h-8 w-8 mx-auto mb-2 text-indigo-500" />
              <p className="text-xs font-bold text-neutral-850">Drag & Drop Legacy Spreadsheet / Document Here</p>
              <p className="text-[10px] text-neutral-400 mt-1 font-mono">Supports .csv, .json, or copy-pasted excel strings.</p>
              <div className="mt-3 flex items-center justify-center gap-2">
                <span className="text-[9px] uppercase tracking-wider font-mono bg-indigo-100 text-indigo-700 font-bold px-2 py-0.5 rounded border border-indigo-200/50">
                  {formatType.toUpperCase()} MODE ACTIVE
                </span>
              </div>
            </div>

            {/* Code Workspace Box */}
            <div className="mt-4">
              <div className="flex items-center justify-between mb-2">
                <label className="text-[10px] font-mono font-semibold text-neutral-400 uppercase tracking-wider flex items-center gap-1">
                  <FileText className="h-3 w-3" /> Input Translation Coordinates
                </label>
                <button 
                  onClick={handleLoadTemplate}
                  className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-600 hover:underline cursor-pointer"
                >
                  <Eye className="h-3 w-3" /> Load Valid {formatType.toUpperCase()} Template
                </button>
              </div>
              <textarea 
                rows={10}
                value={inputText}
                onChange={e => setInputText(e.target.value)}
                placeholder={`Paste your academic ${formatType.toUpperCase()} elements here...`}
                className="w-full text-[11px] font-mono border border-neutral-200 rounded-lg p-3 outline-none focus:border-indigo-500 bg-neutral-50 focus:bg-white"
              ></textarea>
            </div>

            {/* Triggers */}
            <div className="flex gap-2 justify-end mt-4">
              <button 
                onClick={() => { setInputText(""); setParsedPreview([]); setValidationErrors([]); setImportReport(null); }}
                className="rounded-lg border border-neutral-200 bg-white hover:bg-neutral-50 font-semibold text-xs px-4 py-2 transition-all cursor-pointer"
              >
                Clear Entry
              </button>
              <button 
                onClick={handleValidate}
                className="rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs px-4.5 py-2 transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <PlayCircle className="h-4 w-4" /> Parse & Validate Format
              </button>
            </div>

          </div>
        </div>

        {/* Right validation center */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white border border-neutral-200 rounded-xl p-5 shadow-xs">
            <h3 className="font-display font-medium text-sm text-neutral-900 mb-3 flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Validation Engine Report
            </h3>

            {validationErrors.length > 0 ? (
              <div className="space-y-1.5 max-h-48 overflow-y-auto bg-amber-50/50 border border-amber-200 rounded-lg p-3 mb-4 text-left">
                <div className="flex items-center gap-1 text-amber-800 text-xs font-bold">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>Validation Warning ({validationErrors.length} notices)</span>
                </div>
                {validationErrors.map((err, i) => (
                  <p key={i} className="text-[10px] text-neutral-600 font-mono leading-normal">{err}</p>
                ))}
              </div>
            ) : inputText && parsedPreview.length > 0 ? (
              <div className="bg-emerald-50/50 border border-emerald-200 rounded-lg p-3 text-emerald-800 text-xs font-medium flex items-start gap-1.5 mb-4 text-left">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <div>
                  <p className="font-bold">Catalog file schema verified!</p>
                  <p className="text-[10px] opacity-90 mt-0.5">Parsed {parsedPreview.length} clean entries with automated fallback values.</p>
                </div>
              </div>
            ) : (
              <div className="p-6 text-center text-xs text-neutral-400 font-mono">
                No active validations logged. Open or paste template first.
              </div>
            )}

            {/* Duplicate information */}
            <div className="p-3 bg-neutral-50 rounded-lg text-[10px] leading-relaxed text-neutral-500 flex items-start gap-2 border border-neutral-200 text-left">
              <Info className="h-4 w-4 shrink-0 text-indigo-400 mt-0.5" />
              <div>
                <span className="font-bold text-neutral-750">Integrated Duplicate Protection:</span> Underneath, our engine handles duplicate titles, invalid columns, or missing authors automatically by using fallback values and warning logs.
              </div>
            </div>

            {/* Commit Button */}
            {parsedPreview.length > 0 && (
              <button 
                onClick={handleImportSubmit}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-3 rounded-lg mt-4 transition-all cursor-pointer shadow-xs"
              >
                Merge {parsedPreview.length} validated items to database
              </button>
            )}
          </div>

          {/* Import logs reports widget */}
          {importReport && (
            <div className="bg-white border border-neutral-200 rounded-xl p-5 shadow-xs text-left">
              <h3 className="font-display font-medium text-sm text-neutral-900 mb-2">Last Compilation Results</h3>
              <div className="grid grid-cols-2 gap-4 text-center border-b border-neutral-100 pb-3 mb-3">
                <div className="p-2 bg-neutral-50 rounded-lg">
                  <p className="text-xl font-bold font-display text-indigo-650">{importReport.successCount}</p>
                  <p className="text-[9px] text-neutral-500 font-mono">Merged Rows</p>
                </div>
                <div className="p-2 bg-neutral-50 rounded-lg">
                  <p className="text-xl font-bold font-display text-amber-600">{importReport.errors.length}</p>
                  <p className="text-[9px] text-neutral-500 font-mono">Notices Logged</p>
                </div>
              </div>
              <div className="max-h-32 overflow-y-auto divide-y divide-neutral-100">
                {importReport.errors.length === 0 ? (
                  <p className="text-[10px] text-neutral-400 py-3 text-center">No compilation warnings! Zero errors detected.</p>
                ) : (
                  importReport.errors.map((e, idx) => (
                    <p key={idx} className="text-[10px] text-neutral-600 font-mono py-1.5 leading-normal">{e}</p>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Guidelines info card */}
          <div className="bg-neutral-900 text-neutral-400 rounded-xl p-5 text-xs text-left">
            <h4 className="font-display font-medium text-white mb-2 flex items-center gap-1">
              <FileSpreadsheet className="h-3.5 w-3.5 text-indigo-400" /> Spreadsheet Columns Map
            </h4>
            <div className="space-y-2 text-[11px] leading-relaxed">
              <p>When loading CSV folders, map columns correctly:</p>
              <ul className="list-inside list-disc pl-1 space-y-1 font-mono text-[10px]">
                <li><b className="text-white">Books:</b> Title, Author, CategoryId, Quantity, Image, Description, Floor, Row, Shelf, Position Code</li>
                <li><b className="text-white">Users:</b> Name, Email, Phone, Role</li>
                <li><b className="text-white">Borrows:</b> BookId, UserId, Status</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Preview table bottom segment */}
        {parsedPreview.length > 0 && (
          <div className="lg:col-span-12 bg-white border border-neutral-200 rounded-xl p-5 shadow-xs text-left">
            <h3 className="font-display font-medium text-sm text-neutral-900 mb-3">Pre-import Rows Preview ({parsedPreview.length} entries)</h3>
            <div className="overflow-x-auto max-h-64">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-neutral-200 text-neutral-400 font-mono text-[9px] uppercase bg-neutral-50">
                    {Object.keys(parsedPreview[0]).slice(0, 6).map((k, i) => (
                      <th key={i} className="py-2.5 px-3">{k}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 font-mono text-[10px]">
                  {parsedPreview.map((row, idx) => (
                    <tr key={idx} className="hover:bg-neutral-50">
                      {Object.keys(row).slice(0, 6).map((k, i) => (
                        <td key={i} className="py-2 px-3 truncate max-w-[150px]" title={String(row[k])}>
                          {String(row[k])}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
