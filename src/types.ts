export enum Role {
  librarian = "librarian",
  user = "user",
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  avatarUrl?: string;
  joinedAt: string;
  phone?: string;
  membershipId: string;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  isbn: string;
  description: string;
  category: string;
  quantity: number;
  availableQuantity: number;
  coverImage: string;
  shelfLocation: string; // Floor - Row - Position Code
  floor: string;
  row: string;
  positionCode: string;
  addedAt: string;
}

export interface BorrowRecord {
  id: string;
  bookId: string;
  bookTitle: string;
  userId: string;
  userName: string;
  borrowedAt: string;
  dueDate: string;
  returnedAt: string | null;
  status: "borrowed" | "returned" | "overdue" | "pending_approval";
  fineAmount: number;
  finePaid: boolean;
  renewedCount: number;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  priority: "low" | "medium" | "high";
  createdAt: string;
  authorName: string;
}

export interface Notification {
  id: string;
  userId: string; // "all" or specific user ID
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  type: "info" | "warning" | "success" | "danger";
}

export interface LibraryInsight {
  title: string;
  description: string;
  metric: string;
  trend: "up" | "down" | "neutral";
}

export interface ActivityLog {
  id: string;
  userId: string;
  userName: string;
  userRole: Role;
  action: string;
  details: string;
  timestamp: string;
}
