import { User, Book, BorrowRecord, Announcement, Notification, ActivityLog, Role } from "../types";
import { generateSeedData, getBookCover } from "../data/seedData";

// Storage Keys
const KEYS = {
  USERS: "slms_users",
  BOOKS: "slms_books",
  BORROWS: "slms_borrow_records",
  ANNOUNCEMENTS: "slms_announcements",
  NOTIFICATIONS: "slms_notifications",
  ACTIVITIES: "slms_activities",
  CURRENT_USER: "slms_current_user",
  FAVORITES: "slms_favorites"
};

// Initial setup / seed trigger wrapper
export function initDB(): void {
  // If no books are found, seed the entire database
  if (!localStorage.getItem(KEYS.BOOKS)) {
    console.log("Seeding Database...");
    const seed = generateSeedData();
    localStorage.setItem(KEYS.USERS, JSON.stringify(seed.users));
    localStorage.setItem(KEYS.BOOKS, JSON.stringify(seed.books));
    localStorage.setItem(KEYS.BORROWS, JSON.stringify(seed.borrowRecords));
    localStorage.setItem(KEYS.ANNOUNCEMENTS, JSON.stringify(seed.announcements));
    localStorage.setItem(KEYS.NOTIFICATIONS, JSON.stringify(seed.notifications));
    localStorage.setItem(KEYS.ACTIVITIES, JSON.stringify(seed.activities));
    localStorage.setItem(KEYS.FAVORITES, JSON.stringify(seed.favorites));
    console.log("Seeding Completed Successfully!");
  }
}

// Ensure database is initialized at load time
initDB();

// HELPER READ WRITER SCRIPT
function getData<T>(key: string, defaultValue: T): T {
  const raw = localStorage.getItem(key);
  if (!raw) return defaultValue;
  try {
    return JSON.parse(raw) as T;
  } catch (e) {
    return defaultValue;
  }
}

function setData<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value));
}

// CORE PROVIDERS
export const db = {
  initDB,
  // --- USERS ---
  getUsers(): User[] {
    return getData<User[]>(KEYS.USERS, []);
  },
  
  saveUsers(users: User[]): void {
    setData(KEYS.USERS, users);
  },

  addUser(user: Omit<User, "id" | "joinedAt">): User {
    const users = this.getUsers();
    const newUser: User = {
      ...user,
      id: `user-gen-${Date.now()}`,
      joinedAt: new Date().toISOString()
    };
    users.push(newUser);
    this.saveUsers(users);
    this.logActivity(newUser.id, newUser.name, newUser.role, "Add Member", `Created new member profile ${newUser.name} (${newUser.membershipId})`);
    return newUser;
  },

  // --- BOOKS ---
  getBooks(): Book[] {
    return getData<Book[]>(KEYS.BOOKS, []);
  },

  saveBooks(books: Book[]): void {
    setData(KEYS.BOOKS, books);
  },

  addBook(book: Omit<Book, "id" | "addedAt">): Book {
    const books = this.getBooks();
    const newBook: Book = {
      ...book,
      id: `book-gen-${Date.now()}`,
      addedAt: new Date().toISOString()
    };
    books.push(newBook);
    this.saveBooks(books);
    
    // Log Activity
    const cur = this.getCurrentUser();
    if (cur) this.logActivity(cur.id, cur.name, cur.role, "Add Book", `Added book titled "${newBook.title}" by ${newBook.author}`);
    return newBook;
  },

  updateBook(bookId: string, updatedFields: Partial<Book>): Book | null {
    const books = this.getBooks();
    const idx = books.findIndex(b => b.id === bookId);
    if (idx === -1) return null;
    
    const updatedBook = { ...books[idx], ...updatedFields };
    // Adjust available quantity if overall quantity shrank/expanded
    if (updatedFields.quantity !== undefined) {
      const diff = updatedFields.quantity - books[idx].quantity;
      updatedBook.availableQuantity = Math.max(0, books[idx].availableQuantity + diff);
    }
    
    books[idx] = updatedBook;
    this.saveBooks(books);

    const cur = this.getCurrentUser();
    if (cur) this.logActivity(cur.id, cur.name, cur.role, "Update Book", `Updated book metadata for "${updatedBook.title}"`);
    return updatedBook;
  },

  deleteBook(bookId: string): boolean {
    const books = this.getBooks();
    const initialLen = books.length;
    const item = books.find(b => b.id === bookId);
    const filtered = books.filter(b => b.id !== bookId);
    this.saveBooks(filtered);
    
    const cur = this.getCurrentUser();
    if (cur && item) {
      this.logActivity(cur.id, cur.name, cur.role, "Delete Book", `Removed book "${item.title}" from library records`);
    }
    return filtered.length < initialLen;
  },

  // --- BORROW RECORDS ---
  getBorrows(): BorrowRecord[] {
    return getData<BorrowRecord[]>(KEYS.BORROWS, []);
  },

  saveBorrows(borrows: BorrowRecord[]): void {
    setData(KEYS.BORROWS, borrows);
  },

  // Initiate borrowing logic
  requestBorrow(userId: string, bookId: string): BorrowRecord | string {
    const books = this.getBooks();
    const book = books.find(b => b.id === bookId);
    if (!book) return "Book not found.";
    if (book.availableQuantity <= 0) return "No copies currently available on bookshelves.";

    const users = this.getUsers();
    const user = users.find(u => u.id === userId);
    if (!user) return "User profile not found.";

    const borrows = this.getBorrows();
    // Check if duplicate active borrow
    const active = borrows.find(r => r.userId === userId && r.bookId === bookId && r.status !== "returned");
    if (active) return "You already have an active checkout or request pending for this book.";

    // Assemble new record with pending_approval
    const borrowTime = new Date();
    const dueTime = new Date(borrowTime.getTime() + (14 * 24 * 60 * 60 * 1000)); // 14 days default

    const record: BorrowRecord = {
      id: `borrow-gen-${Date.now()}`,
      bookId: book.id,
      bookTitle: book.title,
      userId: user.id,
      userName: user.name,
      borrowedAt: borrowTime.toISOString(),
      dueDate: dueTime.toISOString(),
      returnedAt: null,
      status: "pending_approval",
      fineAmount: 0,
      finePaid: false,
      renewedCount: 0
    };

    borrows.unshift(record);
    this.saveBorrows(borrows);

    this.logActivity(user.id, user.name, user.role, "Borrow Request", `Submitted borrow approval request for "${book.title}"`);
    return record;
  },

  approveBorrow(recordId: string): boolean {
    const borrows = this.getBorrows();
    const recordIdx = borrows.findIndex(r => r.id === recordId);
    if (recordIdx === -1) return false;
    const record = borrows[recordIdx];
    if (record.status !== "pending_approval") return false;

    // Check availability
    const books = this.getBooks();
    const bookIdx = books.findIndex(b => b.id === record.bookId);
    if (bookIdx === -1 || books[bookIdx].availableQuantity <= 0) return false;

    // Update quantities
    books[bookIdx].availableQuantity -= 1;
    this.saveBooks(books);

    // Update record
    record.status = "borrowed";
    record.borrowedAt = new Date().toISOString();
    record.dueDate = new Date(Date.now() + (14 * 24 * 60 * 60 * 1000)).toISOString();
    
    borrows[recordIdx] = record;
    this.saveBorrows(borrows);

    // Send instant notification
    this.sendNotification(record.userId, "Borrow Approved", `Your checkout for "${record.bookTitle}" has been approved! Code: Shelf ${books[bookIdx].positionCode}`, "success");

    const cur = this.getCurrentUser();
    if (cur) this.logActivity(cur.id, cur.name, cur.role, "Approve Checkout", `Librarian approved borrow of "${record.bookTitle}" for member ${record.userName}`);
    return true;
  },

  rejectBorrow(recordId: string): boolean {
    const borrows = this.getBorrows();
    const list = borrows.filter(r => r.id !== recordId);
    if (list.length === borrows.length) return false;
    
    const record = borrows.find(r => r.id === recordId);
    this.saveBorrows(list);

    if (record) {
      this.sendNotification(record.userId, "Borrow Declined", `Your borrow request for "${record.bookTitle}" was rejected or cancelled. Check with desk.`, "warning");
      const cur = this.getCurrentUser();
      if (cur) this.logActivity(cur.id, cur.name, cur.role, "Reject Checkout", `Declined pending request for "${record.bookTitle}"`);
    }
    return true;
  },

  renewBook(recordId: string): BorrowRecord | string {
    const borrows = this.getBorrows();
    const idx = borrows.findIndex(r => r.id === recordId);
    if (idx === -1) return "Borrow session not found.";
    
    const record = borrows[idx];
    if (record.status !== "borrowed" && record.status !== "overdue") return "Book is not in checked-out state.";
    if (record.renewedCount >= 3) return "Maximum renewal attempts reached (Limit: 3 renewals per loan cycle).";

    // Extend due date by 14 days
    const baseDate = record.status === "overdue" ? new Date() : new Date(record.dueDate);
    const newDue = new Date(baseDate.getTime() + (14 * 24 * 60 * 60 * 1000));
    
    record.dueDate = newDue.toISOString();
    record.renewedCount += 1;
    record.status = "borrowed"; // resolve overdue penalty status on renewal
    record.fineAmount = 0; // reset active overdue rate
    
    borrows[idx] = record;
    this.saveBorrows(borrows);

    this.sendNotification(record.userId, "Loan Renewed", `Successfully renewed "${record.bookTitle}". Dynamic deadline is now ${newDue.toLocaleDateString()}.`, "success");
    this.logActivity(record.userId, record.userName, Role.user, "Renew Book", `Renewed loan on "${record.bookTitle}" (Extension Count: ${record.renewedCount})`);
    
    return record;
  },

  processReturn(recordId: string): boolean {
    const borrows = this.getBorrows();
    const idx = borrows.findIndex(r => r.id === recordId);
    if (idx === -1) return false;

    const record = borrows[idx];
    if (record.status === "returned") return false;

    // Refund stock to book inventory
    const books = this.getBooks();
    const bIdx = books.findIndex(b => b.id === record.bookId);
    if (bIdx !== -1) {
      books[bIdx].availableQuantity = Math.min(books[bIdx].quantity, books[bIdx].availableQuantity + 1);
      this.saveBooks(books);
    }

    // Set timestamps and statuses
    const now = new Date();
    record.returnedAt = now.toISOString();
    
    const dueDate = new Date(record.dueDate);
    if (now.getTime() > dueDate.getTime()) {
      const daysOverdue = Math.floor((now.getTime() - dueDate.getTime()) / (24 * 60 * 60 * 1000));
      if (daysOverdue > 0) {
        record.fineAmount = daysOverdue * 1.5;
        record.status = "returned"; // Book has been returned, but outstanding fine remains
        record.finePaid = false;
      } else {
        record.status = "returned";
      }
    } else {
      record.status = "returned";
    }

    borrows[idx] = record;
    this.saveBorrows(borrows);

    this.sendNotification(record.userId, "Return Logged", `Successfully registered return of "${record.bookTitle}". Thank you!`, "success");
    
    const cur = this.getCurrentUser();
    if (cur) {
      this.logActivity(cur.id, cur.name, cur.role, "Process Return", `Processed copy return of "${record.bookTitle}" from user ${record.userName}`);
    }
    return true;
  },

  payFine(recordId: string): boolean {
    const borrows = this.getBorrows();
    const idx = borrows.findIndex(r => r.id === recordId);
    if (idx === -1) return false;
    
    borrows[idx].finePaid = true;
    this.saveBorrows(borrows);
    
    const cur = this.getCurrentUser();
    if (cur) {
      this.logActivity(cur.id, cur.name, cur.role, "Collect Fine", `Processed payment authorization of $${borrows[idx].fineAmount.toFixed(2)} from ${borrows[idx].userName}`);
    }
    return true;
  },

  // --- ANNOUNCEMENTS ---
  getAnnouncements(): Announcement[] {
    return getData<Announcement[]>(KEYS.ANNOUNCEMENTS, []);
  },

  saveAnnouncements(anList: Announcement[]): void {
    setData(KEYS.ANNOUNCEMENTS, anList);
  },

  addAnnouncement(title: string, content: string, priority: "low" | "medium" | "high"): Announcement {
    const list = this.getAnnouncements();
    const cur = this.getCurrentUser() || { name: "System Warden", id: "sys-0", role: Role.librarian };
    const newAnn: Announcement = {
      id: `ann-gen-${Date.now()}`,
      title,
      content,
      priority,
      createdAt: new Date().toISOString(),
      authorName: cur.name
    };
    list.unshift(newAnn);
    this.saveAnnouncements(list);

    // Broadcast automated user-scoped notification!
    const users = this.getUsers().filter(u => u.role === Role.user);
    const notifications = this.getNotifications();
    users.forEach(u => {
      notifications.unshift({
        id: `notif-ann-${Date.now()}-${u.id.substring(0, 5)}`,
        userId: u.id,
        title: `Broadcast: ${title}`,
        message: content.substring(0, 100) + (content.length > 100 ? "..." : ""),
        createdAt: new Date().toISOString(),
        read: false,
        type: priority === "high" ? "danger" : "info"
      });
    });
    this.saveNotifications(notifications);

    this.logActivity(cur.id, cur.name, cur.role, "Create Announcement", `Published banner bulletin "${title}" prioritizing ${priority}`);
    return newAnn;
  },

  deleteAnnouncement(annId: string): boolean {
    const list = this.getAnnouncements();
    const filtered = list.filter(a => a.id !== annId);
    this.saveAnnouncements(filtered);

    const cur = this.getCurrentUser();
    if (cur) this.logActivity(cur.id, cur.name, cur.role, "Delete Announcement", `Deleted announcement board UUID ${annId}`);
    return filtered.length < list.length;
  },

  // --- NOTIFICATIONS ---
  getNotifications(): Notification[] {
    return getData<Notification[]>(KEYS.NOTIFICATIONS, []);
  },

  saveNotifications(notifs: Notification[]): void {
    setData(KEYS.NOTIFICATIONS, notifs);
  },

  sendNotification(userId: string, title: string, message: string, type: "info" | "warning" | "success" | "danger" = "info"): void {
    const notifs = this.getNotifications();
    notifs.unshift({
      id: `notif-app-${Date.now()}`,
      userId,
      title,
      message,
      createdAt: new Date().toISOString(),
      read: false,
      type
    });
    this.saveNotifications(notifs);
  },

  markNotificationsRead(userId: string): void {
    const notifs = this.getNotifications();
    const updated = notifs.map(n => n.userId === userId ? { ...n, read: true } : n);
    this.saveNotifications(updated);
  },

  // --- LOGGING ---
  getActivities(): ActivityLog[] {
    return getData<ActivityLog[]>(KEYS.ACTIVITIES, []).slice(0, 50); // limit to 50 logs for rendering speed
  },

  logActivity(userId: string, userName: string, userRole: Role, action: string, details: string): void {
    const logs = getData<ActivityLog[]>(KEYS.ACTIVITIES, []);
    const newLog: ActivityLog = {
      id: `act-${Date.now()}`,
      userId,
      userName,
      userRole,
      action,
      details,
      timestamp: new Date().toISOString()
    };
    logs.unshift(newLog);
    setData(KEYS.ACTIVITIES, logs);
  },

  // --- AUTHENTICATION ---
  getCurrentUser(): User | null {
    return getData<User | null>(KEYS.CURRENT_USER, null);
  },

  setCurrentUser(user: User | null): void {
    setData(KEYS.CURRENT_USER, user);
  },

  login(emailStr: string, passwordStr: string): User | string {
    const cleanEmail = emailStr.trim().toLowerCase();
    const users = this.getUsers();

    // Support standard dynamic mock override
    if (cleanEmail === "librarian@library.com") {
      const u = users.find(x => x.email === cleanEmail);
      if (u) {
        this.setCurrentUser(u);
        this.logActivity(u.id, u.name, u.role, "Login", "Signed in successfully via email authenticator");
        return u;
      }
    }
    if (cleanEmail === "user@library.com") {
      const u = users.find(x => x.email === cleanEmail);
      if (u) {
        this.setCurrentUser(u);
        this.logActivity(u.id, u.name, u.role, "Login", "Signed in successfully via email authenticator");
        return u;
      }
    }

    // Lookup general records
    const found = users.find(u => u.email === cleanEmail);
    if (!found) {
      return "Incorrect email address or user not registered.";
    }

    this.setCurrentUser(found);
    this.logActivity(found.id, found.name, found.role, "Login", "Signed in successfully via email authenticator");
    return found;
  },

  register(emailStr: string, name: string, phone: string, isLibrarian: boolean = false): User | string {
    const cleanEmail = emailStr.trim().toLowerCase();
    const users = this.getUsers();
    
    const duplicate = users.find(u => u.email === cleanEmail);
    if (duplicate) return "This email is already registered.";

    const role = isLibrarian ? Role.librarian : Role.user;
    const prefix = isLibrarian ? "LIB" : "MEM";
    const serial = 1000 + users.length;
    
    const newUser: User = {
      id: `user-gen-${Date.now()}`,
      email: cleanEmail,
      name: name.trim(),
      role,
      joinedAt: new Date().toISOString(),
      phone: phone.trim(),
      membershipId: `${prefix}-2026-${serial}`,
      avatarUrl: `https://images.unsplash.com/photo-${1500000000000 + (users.length * 5000)}?w=120&h=120&fit=crop&crop=face`
    };

    users.push(newUser);
    this.saveUsers(users);
    this.setCurrentUser(newUser);

    this.logActivity(newUser.id, newUser.name, newUser.role, "Register", `Registered new account as ${role}`);
    return newUser;
  },

  logout(): void {
    const cur = this.getCurrentUser();
    if (cur) {
      this.logActivity(cur.id, cur.name, cur.role, "Logout", "Logged out from system session");
    }
    this.setCurrentUser(null);
  },

  // --- FAVORITES ---
  getFavorites(): string[] {
    return getData<string[]>(KEYS.FAVORITES, []);
  },

  toggleFavorite(bookId: string): string[] {
    const favs = this.getFavorites();
    const idx = favs.indexOf(bookId);
    if (idx === -1) {
      favs.push(bookId);
    } else {
      favs.splice(idx, 1);
    }
    setData(KEYS.FAVORITES, favs);
    return favs;
  },

  // --- RESET ALL ---
  resetData(): void {
    localStorage.removeItem(KEYS.USERS);
    localStorage.removeItem(KEYS.BOOKS);
    localStorage.removeItem(KEYS.BORROWS);
    localStorage.removeItem(KEYS.ANNOUNCEMENTS);
    localStorage.removeItem(KEYS.NOTIFICATIONS);
    localStorage.removeItem(KEYS.ACTIVITIES);
    localStorage.removeItem(KEYS.FAVORITES);
    initDB();
  },

  // --- IMPORT CONTROLLER ---
  importDataset(booksToImport: any[], usersToImport: any[], borrowRecordsToImport: any[]): { success: boolean; errors: string[]; bookCount: number; userCount: number; borrowCount: number } {
    let bookCount = 0;
    let userCount = 0;
    let borrowCount = 0;
    const errors: string[] = [];
    const books = this.getBooks();
    const users = this.getUsers();
    const borrows = this.getBorrows();

    const cur = this.getCurrentUser() || { id: "sys", name: "Librarian", role: Role.librarian };

    const categoryMap: Record<string, string> = {
      "cat-1": "Computer Science",
      "cat-2": "Artificial Intelligence",
      "cat-3": "Software Engineering",
      "cat-4": "Data Analytics",
      "cat-5": "Mathematics",
      "cat-6": "Physics",
      "cat-7": "Business & Management",
      "cat-8": "Economics",
      "cat-9": "Literature & Fiction",
      "cat-10": "History",
      "cat-11": "Philosophy",
      "cat-12": "Psychology"
    };

    // Helpmethod to create deterministic ISBN
    const generateISBNFromTitle = (title: string, author: string): string => {
      let hash = 0;
      const combo = title + author;
      for (let i = 0; i < combo.length; i++) {
        hash = (hash << 5) - hash + combo.charCodeAt(i);
        hash |= 0;
      }
      const cleanHash = Math.abs(hash).toString().padStart(9, "0").substring(0, 9);
      return `978-0-${cleanHash.substring(0, 3)}-${cleanHash.substring(3, 8)}-3`;
    };

    // 1. Process books
    booksToImport.forEach((b, idx) => {
      // 1.1 Vital Title check
      const rawTitle = b.title || b.Title;
      if (!rawTitle || !String(rawTitle).trim()) {
        errors.push(`Row #${idx + 1} validation failed: missing "Title" attribute. Entry skipped.`);
        return;
      }
      const cleanTitle = String(rawTitle).trim();

      // 1.2 Author warning & fallback
      let rawAuthor = b.author || b.Author;
      if (!rawAuthor || !String(rawAuthor).trim()) {
        errors.push(`Row #${idx + 1} alert: Missing "Author". Defaulting to "Unknown Author".`);
        rawAuthor = "Unknown Author";
      }
      const cleanAuthor = String(rawAuthor).trim();

      // 1.3 CategoryId mapping check & automatic generation
      let rawCat = b.category || b.category_id || b.CategoryId || b.Category;
      let mappedCategory = "General Reference";
      if (!rawCat || !String(rawCat).trim()) {
        errors.push(`Row #${idx + 1} alert: Unmapped or invalid category. Defaulting to "General Reference".`);
      } else {
        const catStr = String(rawCat).trim();
        if (categoryMap[catStr]) {
          mappedCategory = categoryMap[catStr];
        } else if (catStr.startsWith("cat-")) {
          // Automatic Generation
          const num = catStr.substring(4);
          mappedCategory = "Category " + num;
          errors.push(`Row #${idx + 1} note: Category "${catStr}" created dynamically.`);
        } else {
          mappedCategory = catStr;
        }
      }

      // 1.4 Quantity parsing & default
      const rawQuantity = b.quantity || b.Quantity;
      let totalQty = 3;
      if (rawQuantity !== undefined) {
        const numQty = Number(rawQuantity);
        if (isNaN(numQty) || numQty < 0) {
          errors.push(`Row #${idx + 1} alert: Invalid quantity "${rawQuantity}". Standardized to 3.`);
        } else {
          totalQty = Math.floor(numQty);
        }
      }

      // 1.5 ISBN duplication, mapping & generation
      const origIsbn = b.isbn || b.Isbn;
      const finalIsbn = origIsbn ? String(origIsbn).trim() : generateISBNFromTitle(cleanTitle, cleanAuthor);

      const isDupIsbn = books.some(old => old.isbn === finalIsbn);
      if (isDupIsbn) {
        errors.push(`Row #${idx + 1} skipped: Book with matching ISBN/Signature "${finalIsbn}" already exists in indices.`);
        return;
      }

      // 1.6 Duplicate Title warning
      const isTitleDup = books.some(old => old.title.toLowerCase() === cleanTitle.toLowerCase() && old.author.toLowerCase() === cleanAuthor.toLowerCase());
      if (isTitleDup) {
        errors.push(`Row #${idx + 1} warning: Identical title "${cleanTitle}" by ${cleanAuthor} detected in registers.`);
      }

      const floor = b.floor || b.Floor || "Floor 1";
      const rowVal = b.row || b.Row || "Row 4";
      const posCode = b.positionCode || b.position_code || b["Position Code"] || b.shelf || b.Shelf || "CO-COM-1";
      const description = b.description || b.Description || "Imported item with automated data parsing.";
      const image = b.coverImage || b.cover_image || b.Image || b.image || getBookCover(mappedCategory, idx);

      books.push({
        id: `book-import-${Date.now()}-${idx}`,
        title: cleanTitle,
        author: cleanAuthor,
        isbn: finalIsbn,
        description,
        category: mappedCategory,
        quantity: totalQty,
        availableQuantity: totalQty,
        coverImage: image,
        floor,
        row: rowVal,
        positionCode: posCode,
        shelfLocation: `${floor} // ${rowVal} // ${posCode}`,
        addedAt: new Date().toISOString()
      });
      bookCount++;
    });

    // 2. Process users
    usersToImport.forEach((u, idx) => {
      if (!u.email || !u.name) {
        errors.push(`User row #${idx + 1} validation failed: missing Name or Email.`);
        return;
      }

      const cleanEmail = String(u.email).toLowerCase().trim();
      const isDup = users.some(old => old.email === cleanEmail);
      if (isDup) {
        errors.push(`User row #${idx + 1} rejected: Duplicate email "${u.email}" is registered.`);
        return;
      }

      const isLibrarian = u.role === "librarian";
      const prefix = isLibrarian ? "LIB" : "MEM";
      const serial = 1000 + users.length;

      users.push({
        id: `user-import-${Date.now()}-${idx}`,
        email: cleanEmail,
        name: String(u.name),
        role: isLibrarian ? Role.librarian : Role.user,
        joinedAt: new Date().toISOString(),
        phone: u.phone ? String(u.phone) : "N/A",
        membershipId: `${prefix}-2026-${serial}`,
        avatarUrl: `https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&h=120&fit=crop`
      });
      userCount++;
    });

    // 3. Process Borrow records
    borrowRecordsToImport.forEach((r, idx) => {
      if (!r.bookId || !r.userId) {
        errors.push(`Borrow Record row #${idx + 1} validation failed: missing bookId or userId.`);
        return;
      }

      const book = books.find(b => b.id === r.bookId || b.isbn === r.bookId);
      const user = users.find(u => u.id === r.userId || u.membershipId === r.userId || u.email === r.userId);

      if (!book) {
        errors.push(`Borrow Record row #${idx + 1} rejected: Book Reference "${r.bookId}" matches no registered titles.`);
        return;
      }
      if (!user) {
        errors.push(`Borrow Record row #${idx + 1} rejected: User Reference "${r.userId}" matches no registered accounts.`);
        return;
      }

      const borrowTime = r.borrowedAt ? new Date(r.borrowedAt) : new Date();
      const dueTime = r.dueDate ? new Date(r.dueDate) : new Date(borrowTime.getTime() + 14 * 24 * 60 * 60 * 1000);
      const retTime = r.returnedAt ? new Date(r.returnedAt) : null;

      borrows.unshift({
        id: `borrow-import-${Date.now()}-${idx}`,
        bookId: book.id,
        bookTitle: book.title,
        userId: user.id,
        userName: user.name,
        borrowedAt: borrowTime.toISOString(),
        dueDate: dueTime.toISOString(),
        returnedAt: retTime ? retTime.toISOString() : null,
        status: r.status || (retTime ? "returned" : "borrowed"),
        fineAmount: r.fineAmount ? Number(r.fineAmount) : 0,
        finePaid: r.finePaid === true || r.finePaid === "true",
        renewedCount: r.renewedCount ? Number(r.renewedCount) : 0
      });
      borrowCount++;
    });

    if (bookCount > 0) this.saveBooks(books);
    if (userCount > 0) this.saveUsers(users);
    if (borrowCount > 0) this.saveBorrows(borrows);

    this.logActivity(cur.id, cur.name, cur.role, "Import Center", `Batch compiled with ${bookCount} books, ${userCount} profiles, and ${borrowCount} records. Total validation reports: ${errors.length}.`);

    return {
      success: bookCount > 0 || userCount > 0 || borrowCount > 0,
      errors,
      bookCount,
      userCount,
      borrowCount
    };
  }
};
