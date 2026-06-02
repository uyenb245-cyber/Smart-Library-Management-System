import { Book, User, BorrowRecord, Announcement, Notification, Role, ActivityLog } from "../types";

export interface CategoryDefinition {
  id: string;
  name: string;
  subjects: string[];
  authors: string[];
  codeStems: string[];
  unsplashPool: string[];
}

export const CATEGORY_DEFS: CategoryDefinition[] = [
  {
    id: "cat-1",
    name: "Computer Science",
    subjects: ["Computer Networks", "Database Engines", "Compiler Design", "Automata Theory", "Parallel Computing", "Computer Architecture", "Cryptography Protocols", "Network Security", "Distributed Systems", "Operating Systems"],
    authors: ["Alfred V. Aho", "Jeffrey D. Ullman", "Hennessy & Patterson", "Leslie Lamport", "Vint Cerf", "Andrew S. Tanenbaum", "Thomas H. Cormen", "Silberschatz & Galvin", "Donald E. Knuth", "W. Richard Stevens"],
    codeStems: ["CO-COM", "CO-DAT", "CO-COM", "CO-AUT", "CO-PAR", "CO-COM", "CO-CRY", "CO-NET", "CO-DIS", "CO-OPE"],
    unsplashPool: ["1555066931-4365d14bab8c", "1542831371-29b0f74f9713", "1607799279861-4dd421887fb3", "1515879218367-8466d910aaa4"]
  },
  {
    id: "cat-2",
    name: "Artificial Intelligence",
    subjects: ["Natural Language Processing", "Neural Networks", "Heuristics", "Superintelligence", "Pattern Recognition", "Large Language Models", "Speech Recognition", "Robotics Science", "Machine Learning", "Computer Vision"],
    authors: ["Aurélien Géron", "Nick Bostrom", "Yann LeCun", "Yoshua Bengio", "Andrew Ng", "Ian Goodfellow", "Stuart Russell", "Peter Norvig", "Christopher M. Bishop", "Richard S. Sutton"],
    codeStems: ["AR-NAT", "AR-NEU", "AR-HEU", "AR-SUP", "AR-PAT", "AR-LAR", "AR-SPE", "AR-ROB", "AR-MAC", "AR-COM"],
    unsplashPool: ["1526374965328-7f61d4dc18c5", "1507146426996-ef05306b995a", "1535378917042-10a22c95931a", "1620712943543-bcc4688e7485"]
  },
  {
    id: "cat-3",
    name: "Software Engineering",
    subjects: ["Agile Methodologies", "Test-Driven Development", "API Design", "DevOps Pipelines", "Microservices", "System Design", "Legacy Codebase", "Clean Code", "Design Patterns", "Software Architecture"],
    authors: ["Grady Booch", "Sam Newman", "Fred Brooks", "Gene Kim", "Dave Farley", "Robert C. Martin", "Martin Fowler", "Erich Gamma", "Steve McConnell", "Kent Beck"],
    codeStems: ["SO-AGI", "SO-TES", "SO-API", "SO-DEV", "SO-MIC", "SO-SYS", "SO-LEG", "SO-CLE", "SO-DES", "SO-SOF"],
    unsplashPool: ["1618401471353-b98aedd07871", "1531403009284-440f080d1e12", "1504639725590-34d0984388bd", "1629654297299-c8506221ca97"]
  },
  {
    id: "cat-4",
    name: "Data Analytics",
    subjects: ["Data Visualization", "Exploratory Data Analysis", "Mining of Massive Datasets", "Feature Engineering", "Database Analytics", "Predictive Modeling", "Data Science", "Big Data Science", "Data Analytics", "Probability and Statistics"],
    authors: ["Joel Grus", "Foster Provost", "Jure Leskovec", "Cathy O'Neil", "Nate Silver", "Wes McKinney", "Hadley Wickham", "Trevor Hastie", "Robert Tibshirani", "Jake VanderPlas"],
    codeStems: ["DA-DAT", "DA-EXP", "DA-MIN", "DA-FEA", "DA-DAT", "DA-PRE", "DA-DAT", "DA-BIG", "DA-DAT", "DA-PRO"],
    unsplashPool: ["1551288049-bebda4e38f71", "1504868584819-f8e8b4b6d7e3", "1581091226825-a6a2a5aee158", "1460925895917-afdab827c52f"]
  },
  {
    id: "cat-5",
    name: "Mathematics",
    subjects: ["Mathematical Analysis", "Probability Theory", "Set Theory", "Geometry", "Numerical Methods", "Calculus", "Algebra", "Topology", "Number Theory", "Differential Equations"],
    authors: ["Ian Stewart", "David Hilbert", "Serge Lang", "G. H. Hardy", "Richard Courant", "Gilbert Strang", "Walter Rudin", "Michael Spivak", "Terence Tao", "Paul Halmos"],
    codeStems: ["MA-MAT", "MA-PRO", "MA-SET", "MA-GEO", "MA-NUM", "MA-CAL", "MA-ALG", "MA-TOP", "MA-NUM", "MA-DIF"],
    unsplashPool: ["1635070041078-e363dbe005cb", "1509228468518-180dd4864904", "1606326608606-aa0b62935f2b", "1453733190148-c44698c26578"]
  },
  {
    id: "cat-6",
    name: "Physics",
    subjects: ["Particle Physics", "Solid State Physics", "Plasma Physics", "Optics & Light", "Quantum Mechanics", "Thermodynamics", "Astrophysics", "Classical Mechanics", "Electromagnetism", "General Relativity"],
    authors: ["Leonard Susskind", "Roger Penrose", "Sean Carroll", "Robert Resnick", "David J. Griffiths", "Richard Feynman", "Stephen Hawking", "Carl Sagan", "Brian Greene", "Neil deGrasse Tyson"],
    codeStems: ["PH-PAR", "PH-SOL", "PH-PLA", "PH-OPT", "PH-QUA", "PH-THE", "PH-AST", "PH-CLA", "PH-ELE", "PH-GEN"],
    unsplashPool: ["1461360370896-922624d12aa1", "1506703719100-a0f3a48c0f86", "1446776811953-b23d57bd21aa", "1451187580459-43490279c0fa"]
  },
  {
    id: "cat-7",
    name: "Business & Management",
    subjects: ["Retail Analytics", "Organizational Behavior", "Human Resources", "Entrepreneurship", "Leadership Skills", "Business Management", "Marketing Strategy", "Corporate Finance", "Negotiation Tactics", "Scaleup Acceleration"],
    authors: ["Eric Ries", "Adam Grant", "Daniel Pink", "John C. Maxwell", "Stephen Covey", "Peter Drucker", "Clayton Christensen", "Simon Sinek", "Sheryl Sandberg", "Jim Collins"],
    codeStems: ["BU-RET", "BU-ORG", "BU-HUM", "BU-ENT", "BU-LEA", "BU-BUS", "BU-MAR", "BU-COR", "BU-NEG", "BU-SCA"],
    unsplashPool: ["1507679799987-c73779587ccf", "1454165804606-c3d57bc86b40", "1542744094-3a31f103e35f", "1431540015161-0bf868a2d407"]
  },
  {
    id: "cat-8",
    name: "Economics",
    subjects: ["Game Theory", "Development Economics", "Economics", "Macroeconomic Policy", "Microeconomic Theory", "Financial Markets", "Behavioral Economics", "Global Trade", "Public Finance", "Economic History"],
    authors: ["Joseph Stiglitz", "N. Gregory Mankiw", "Richard Thaler", "Steven Levitt", "Daron Acemoglu", "Adam Smith", "John Maynard Keynes", "Thomas Piketty", "Milton Friedman", "Paul Krugman"],
    codeStems: ["EC-GAM", "EC-DEV", "EC-ECO", "EC-MAC", "EC-MIC", "EC-FIN", "EC-BEH", "EC-GLO", "EC-PUB", "EC-ECO"],
    unsplashPool: ["1611974789855-9c2a0a7236a3", "1526304640581-d334cdbbf45e", "1559526324-4b87b5e36e44", "1590283603385-17ffb3a7f29f"]
  },
  {
    id: "cat-9",
    name: "Literature & Fiction",
    subjects: ["Gothic Romances", "Classic Literature", "Dystopian Futures", "Historical Fiction", "Creative Poetry", "Narrative Prose", "Renaissance Dramas", "Fictional Worlds", "Magical Realism", "Epic Tragedies"],
    authors: ["F. Scott Fitzgerald", "Ernest Hemingway", "Leo Tolstoy", "Fyodor Dostoevsky", "Toni Morrison", "William Shakespeare", "George Orwell", "Virginia Woolf", "Gabriel García Márquez", "Jane Austen"],
    codeStems: ["LI-GOT", "LI-CLA", "LI-DYS", "LI-HIS", "LI-CRE", "LI-NAR", "LI-REN", "LI-FIC", "LI-MAG", "LI-EPI"],
    unsplashPool: ["1497633762265-9d179a990aa6", "1512820790803-83ca734da794", "1516979187457-637abb4f9353", "1544947950-fa07a98d237f"]
  },
  {
    id: "cat-10",
    name: "History",
    subjects: ["Ancient Civilizations", "The Roman Empire", "World War Chronicles", "Medieval Epochs", "The French Revolution", "Modern European Politics", "Industrial Revolutions", "Colonial Empires", "The Cold War Era", "Global Milestones"],
    authors: ["Jared Diamond", "Antony Beevor", "Mary Beard", "Niall Ferguson", "Doris Kearns Goodwin", "Herodotus", "Edward Gibbon", "Howard Zinn", "Yuval Noah Harari", "Eric Hobsbawm"],
    codeStems: ["HI-ANC", "HI-THE", "HI-WOR", "HI-MED", "HI-THE", "HI-MOD", "HI-IND", "HI-COL", "HI-THE", "HI-GLO"],
    unsplashPool: ["1447069387593-a5de0862481e", "1516979187457-637abb4f9353", "1544947950-fa07a98d237f", "1497633762265-9d179a990aa6"]
  },
  {
    id: "cat-11",
    name: "Philosophy",
    subjects: ["Stoic Wisdom", "Epistemology Foundation", "Ethics and Reason", "Metaphysical Queries", "Political Philosophy", "Eastern Thought", "Mind-Body Dualism", "Nihilism & Meaning", "Feminist Philology", "Existentialism"],
    authors: ["Albert Camus", "Marcus Aurelius", "Arthur Schopenhauer", "Bertrand Russell", "Simone de Beauvoir", "Plato", "Aristotle", "Immanuel Kant", "Friedrich Nietzsche", "Jean-Paul Sartre"],
    codeStems: ["PH-STO", "PH-EPI", "PH-ETH", "PH-MET", "PH-POL", "PH-EAS", "PH-MIN", "PH-NIH", "PH-FEM", "PH-EXI"],
    unsplashPool: ["1513364776144-60967b0f800f", "1501472312651-726afd116ff1", "1541963463532-d68292c34b19", "1589829085413-56de8ae18c73"]
  },
  {
    id: "cat-12",
    name: "Psychology",
    subjects: ["Neuropsychology", "Child Development", "Social Psychology", "Therapeutic Practices", "The Human Mind", "Emotional Intelligence", "Decision Psychology", "Anxiety Networks", "Cognitive Behavior", "Human Personality"],
    authors: ["Viktor Frankl", "Carol Dweck", "Jean Piaget", "Philip Zimbardo", "Abraham Maslow", "Sigmund Freud", "Carl Jung", "B. F. Skinner", "Daniel Kahneman", "Oliver Sacks"],
    codeStems: ["PS-NEU", "PS-CHI", "PS-SOC", "PS-THE", "PS-THE", "PS-EMO", "PS-DEC", "PS-ANX", "PS-COG", "PS-HUM"],
    unsplashPool: ["1522075469751-3a6694fb2f61", "1544717305-2782549b5136", "1516979187457-637abb4f9353", "1544947950-fa07a98d237f"]
  }
];

export function getBookCover(category: string, index: number): string {
  const matched = CATEGORY_DEFS.find(c => c.name === category);
  const list = matched?.unsplashPool || ["1544947950-fa07a98d237f"];
  const id = list[index % list.length];
  return `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&q=80&w=400`;
}

// Generate the complete 312 CSV books file strictly following exact headers
export function generateCSVString(): string {
  let csv = "Title,Author,CategoryId,Quantity,Image,Description,Floor,Row,Shelf,Position Code\n";
  const textModifiers = [
    "and Methodologies",
    "Explained",
    "and Applications",
    "Frameworks",
    "and Algorithms",
    "in Action",
    "Concepts",
    "for Professionals",
    "for Engineers",
    "in Practice"
  ];

  CATEGORY_DEFS.forEach((cat, catIdx) => {
    const C = catIdx + 1;
    for (let k = 1; k <= 26; k++) {
      const idx = (k - 1) % 10;
      const subject = cat.subjects[idx];
      const author = cat.authors[idx];

      let title = "";
      if (idx === 0) title = `Advanced ${subject} and Methodologies`;
      else if (idx === 1) title = `Introduction to ${subject} Explained`;
      else if (idx === 2) title = `Foundations of ${subject} and Applications`;
      else if (idx === 3) title = `The Art of ${subject} Frameworks`;
      else if (idx === 4) title = `Applied ${subject} and Algorithms`;
      else if (idx === 5) title = `Handbook of ${subject} in Action`;
      else if (idx === 6) title = `Understanding ${subject} Concepts`;
      else if (idx === 7) title = `The Practice of ${subject} for Professionals`;
      else if (idx === 8) title = `Concepts in ${subject} for Engineers`;
      else if (idx === 9) title = `Principles of ${subject} in Practice`;

      const quantity = [5, 6, 7, 8, 4][(k - 1) % 5];
      const unsplashId = cat.unsplashPool[(k - 1) % cat.unsplashPool.length];
      const image = `https://images.unsplash.com/photo-${unsplashId}?auto=format&fit=crop&q=80&w=400`;
      const description = `This highly referenced manual explores ${subject} within the framework of ${textModifiers[idx]}. Recommended reading for university upper-division and research level assignments.`;

      const floor = `Floor ${((C - 1) % 4) + 1}`;
      const row = `Row ${[4, 5, 6, 3][(k - 1) % 4]}`;
      const shelf = `Shelf ${["B", "C", "D", "E", "A"][(k - 1) % 5]}`;
      const positionCode = `${cat.codeStems[idx]}-${k}`;

      const q = (str: string) => `"${str.replace(/"/g, '""')}"`;
      csv += `${q(title)},${q(author)},${cat.id},${quantity},${q(image)},${q(description)},${floor},${row},${shelf},${positionCode}\n`;
    }
  });

  return csv;
}

// In-app lightweight CSV-to-JSON parser
export function parseCSV(text: string): Record<string, string>[] {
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

export function generateSeedData() {
  const categories = CATEGORY_DEFS.map(c => c.name);

  // 1. Generate 50 Users + 10 Librarians (60 unique profiles total)
  const users: User[] = [];

  // Seed Admin Librarian Primary
  users.push({
    id: "user-lib-1",
    email: "librarian@library.com",
    name: "Sarah Jenkins",
    role: Role.librarian,
    avatarUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&h=120&fit=crop&crop=face",
    joinedAt: "2024-01-15T08:30:00Z",
    phone: "555-0100",
    membershipId: "LIB-2024-101"
  });

  // Seed Member User Primary
  users.push({
    id: "user-usr-1",
    email: "user@library.com",
    name: "Alex Rivers",
    role: Role.user,
    avatarUrl: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&h=120&fit=crop&crop=face",
    joinedAt: "2024-02-10T11:45:00Z",
    phone: "555-0201",
    membershipId: "MEM-2024-101"
  });

  const firstNames = ["James", "Emma", "Liam", "Olivia", "Noah", "Ava", "Oliver", "Sophia", "Lucas", "Isabella", "Mason", "Mia", "Ethan", "Charlotte", "Logan", "Amelia", "Jacob", "Harper", "Michael", "Evelyn", "Aiden", "Abigail", "Henry", "Emily", "Alexander", "Daniel", "Madison", "Matthew", "Elizabeth", "Jackson", "Avery", "David", "Evelyn", "Joseph", "Chloe", "Samuel", "Ella", "Sebastian", "Grace", "Carter", "Victoria", "Wyatt", "Scarlett", "John", "Zoey", "Owen", "Lily", "Luke", "Lillian", "Gabriel"];
  const lastNames = ["Smith", "Johnson", "Williams", "Brown", "Jones", "Miller", "Davis", "Garcia", "Rodriguez", "Wilson", "Martinez", "Anderson", "Taylor", "Thomas", "Hernandez", "Moore", "Martin", "Jackson", "Thompson", "White", "Lopez", "Lee", "Gonzalez", "Harris", "Clark", "Lewis", "Robinson", "Walker", "Young", "Allen", "King", "Wright", "Scott", "Torres", "Nguyen", "Hill", "Flores", "Green", "Adams", "Nelson", "Baker", "Hall", "Rivera", "Campbell", "Mitchell", "Carter", "Roberts", "Gomez", "Phillips", "Evans"];

  // Generate 49 extra User Members to make exactly 50 total members (Alex + 49 = 50)
  for (let i = 2; i <= 50; i++) {
    const fIdx = (i * 7) % firstNames.length;
    const lIdx = (i * 13) % lastNames.length;
    const name = `${firstNames[fIdx]} ${lastNames[lIdx]}`;
    const email = `${firstNames[fIdx].toLowerCase()}.${lastNames[lIdx].toLowerCase()}${i}@library.com`;

    users.push({
      id: `user-usr-${i}`,
      email,
      name,
      role: Role.user,
      avatarUrl: `https://images.unsplash.com/photo-${1500000000000 + (i * 35000)}?w=120&h=120&fit=crop&crop=face`,
      joinedAt: new Date(2024, i % 12, (i * 3) % 28 + 1).toISOString(),
      phone: `555-0${200 + i}`,
      membershipId: `MEM-2024-${500 + i}`
    });
  }

  // Generate 9 extra Librarians to make exactly 10 total librarians (Sarah + 9 = 10)
  const libFirstNames = ["Julian", "Clara", "Arthur", "Nora", "Simon", "Rose", "Felix", "Diana", "Hugo"];
  const libLastNames = ["Crane", "Vance", "Pendelton", "Wilde", "Sterling", "Huxley", "Borges", "Monroe", "Thatcher"];

  for (let i = 2; i <= 10; i++) {
    const name = `${libFirstNames[i - 2]} ${libLastNames[i - 2]}`;
    const email = `${libFirstNames[i - 2].toLowerCase()}.${libLastNames[i - 2].toLowerCase()}@library.com`;

    users.push({
      id: `user-lib-${i}`,
      email,
      name,
      role: Role.librarian,
      avatarUrl: `https://images.unsplash.com/photo-${1510000000000 + (i * 45000)}?w=120&h=120&fit=crop&crop=face`,
      joinedAt: new Date(2024, i % 12, (i * 5) % 28 + 1).toISOString(),
      phone: `555-010${i}`,
      membershipId: `LIB-2024-10${i}`
    });
  }

  // 2. Parse programmatic CSV string to yield exactly 312 seeded books
  const books: Book[] = [];
  const rawCSV = generateCSVString();
  const csvRows = parseCSV(rawCSV);

  let isbnCounter = 9783161484100;
  csvRows.forEach((row, idx) => {
    const catDef = CATEGORY_DEFS.find(c => c.id === row.CategoryId) || CATEGORY_DEFS[0];
    const categoryName = catDef.name;

    const totalQty = Number(row.Quantity) || 5;
    const floor = row.Floor || "Floor 1";
    const rowVal = row.Row || "Row 4";
    const posCode = row["Position Code"] || "CO-COM-1";

    books.push({
      id: `book-seed-${idx}`,
      title: row.Title,
      author: row.Author,
      isbn: `978-${String(isbnCounter).substring(3, 4)}-${String(isbnCounter).substring(4, 7)}-${String(isbnCounter).substring(7, 12)}-${idx % 10}`,
      description: row.Description,
      category: categoryName,
      quantity: totalQty,
      availableQuantity: totalQty,
      coverImage: row.Image,
      floor,
      row: rowVal,
      positionCode: posCode,
      shelfLocation: `${floor} // ${rowVal} // ${posCode}`,
      addedAt: new Date(2024, (idx % 11), (idx * 5) % 28 + 1).toISOString()
    });

    isbnCounter += 17;
  });

  // 3. Generate exactly 1000 Borrow Records
  const borrowRecords: BorrowRecord[] = [];
  const currentDate = new Date(2026, 5, 1);
  const activeMembers = users.filter(u => u.role === Role.user);

  for (let i = 0; i < 1000; i++) {
    const user = activeMembers[i % activeMembers.length];
    const bookIndex = (i * 17) % books.length;
    const book = books[bookIndex];

    const totalDaysBack = 365;
    const daysBack = totalDaysBack - Math.floor((i * 0.36) % totalDaysBack);
    const borrowTime = new Date(currentDate.getTime() - (daysBack * 24 * 60 * 60 * 1000));
    const dueTime = new Date(borrowTime.getTime() + (14 * 24 * 60 * 60 * 1000));

    let status: "borrowed" | "returned" | "overdue" | "pending_approval" = "returned";
    let returnedTime: Date | null = null;
    let fineAmount = 0;
    let finePaid = false;
    let renewedCount = 0;

    const isRecent = daysBack < 25;

    if (isRecent) {
      const val = (i * 19) % 100;
      if (val < 15) {
        status = "pending_approval";
      } else if (val < 50) {
        status = "borrowed";
        if (dueTime.getTime() < currentDate.getTime()) {
          status = "overdue";
          const daysOverdue = Math.floor((currentDate.getTime() - dueTime.getTime()) / (24 * 60 * 60 * 1000));
          fineAmount = daysOverdue * 1.5;
          finePaid = false;
        }
      } else {
        status = "returned";
        returnedTime = new Date(borrowTime.getTime() + Math.floor(((i % 10) + 4) * 24 * 60 * 60 * 1000));
        if (returnedTime.getTime() > dueTime.getTime()) {
          const daysLate = Math.floor((returnedTime.getTime() - dueTime.getTime()) / (24 * 60 * 60 * 1000));
          fineAmount = daysLate * 1.5;
          finePaid = (i % 3 !== 0);
        }
      }
    } else {
      status = "returned";
      returnedTime = new Date(borrowTime.getTime() + Math.floor(((i % 8) + 4) * 24 * 60 * 60 * 1000));
      if (returnedTime.getTime() > dueTime.getTime()) {
        const daysLate = Math.floor((returnedTime.getTime() - dueTime.getTime()) / (24 * 60 * 60 * 1000));
        fineAmount = daysLate * 1.5;
        finePaid = true;
      }
    }

    if ((status === "borrowed" || status === "overdue") && book.availableQuantity > 0) {
      book.availableQuantity -= 1;
    } else if (status === "borrowed" || status === "overdue") {
      status = "returned";
      returnedTime = new Date(borrowTime.getTime() + 5 * 24 * 60 * 60 * 1000);
    }

    borrowRecords.push({
      id: `borrow-gen-${i}`,
      bookId: book.id,
      bookTitle: book.title,
      userId: user.id,
      userName: user.name,
      borrowedAt: borrowTime.toISOString(),
      dueDate: dueTime.toISOString(),
      returnedAt: returnedTime ? returnedTime.toISOString() : null,
      status,
      fineAmount,
      finePaid,
      renewedCount
    });
  }

  // 4. Generate exactly 100 User Favorites in list
  // The slms_favorites represents favorite book IDs. Let's pre-populate it with 100 unique book IDs.
  const favorites: string[] = [];
  const step = Math.floor(books.length / 100) || 1;
  for (let idx = 0; idx < books.length && favorites.length < 100; idx += step) {
    if (books[idx]) {
      favorites.push(books[idx].id);
    }
  }
  // Fill remainers if needed
  let fallbackIdx = 0;
  while (favorites.length < 100 && fallbackIdx < books.length) {
    const bid = books[fallbackIdx].id;
    if (!favorites.includes(bid)) {
      favorites.push(bid);
    }
    fallbackIdx++;
  }

  // 5. Generate exactly 20 Announcements
  const announcements: Announcement[] = [];
  const announcementTemplates = [
    { title: "Summer Term Library Hours Extended", content: "We are expanding our library opening hours on weekends! Saturdays open 9am to 8pm, and Sundays 10am to 6pm. Access research spaces seamlessly.", priority: "medium" as const },
    { title: "Smart Schema Live DB Migration Complete", content: "The entire catalog database migrated to production-ready memory syncing. Check borrowed lists directly via the cabinet interface.", priority: "high" as const },
    { title: "Dynamic Academic Resource Import Active", content: "Our custom CSV mapping and catalog validation engines are now live. Import high-quality, University-level datasets instantly via CSV, XLSX, or JSON formats.", priority: "low" as const },
    { title: "Overdue Book Daily Fee Fine Adjustment", content: "To guarantee equitable books access, daily late fines adjusted to $1.50 per day. Please renew your documents within your user cabinet.", priority: "high" as const },
    { title: "LibraryOS SaaS Platform Release Notes", content: "Welcome to our newly updated Frosted Glass edition catalog system. Includes full role protection, reports exporting, with modern Glassmorphic dashboards.", priority: "medium" as const },
  ];

  for (let i = 0; i < 20; i++) {
    const template = announcementTemplates[i % announcementTemplates.length];
    announcements.push({
      id: `ann-seed-${i}`,
      title: i === 0 ? template.title : `${template.title} (Bulletin #${i + 1})`,
      content: template.content,
      priority: template.priority,
      createdAt: new Date(currentDate.getTime() - (i * 3 * 24 * 60 * 60 * 1000)).toISOString(),
      authorName: i % 2 === 0 ? "Sarah Jenkins" : "System Automated"
    });
  }

  // 6. Generate exactly 100 Notifications (assigned among active members)
  const notifications: Notification[] = [];
  const notificationTitles = [
    { title: "Borrow Request Approved", message: "Your borrow request is accepted! Reach Shelf-3B to retrieve your physical copy.", type: "success" as const },
    { title: "Overdue Penalty Registered", message: "A fee notice of $1.50 is assigned to your profile. Please drop of late books or renew.", type: "danger" as const },
    { title: "Active Document Due Imminently", message: "The checkout period is closing in 48 hours. Renew online via your cabinet dashboard.", type: "warning" as const },
    { title: "Special Collection Cataloged", message: "Over 50 books in Classical Epistemology and Literature entered Floor 3 today.", type: "info" as const },
    { title: "Active Renewal Granted", message: "Renewal processed. The due deadline is extended by an extra 14 days.", type: "success" as const },
  ];

  for (let i = 0; i < 100; i++) {
    const template = notificationTitles[i % notificationTitles.length];
    const user = activeMembers[i % activeMembers.length];
    notifications.push({
      id: `notif-seed-${i}`,
      userId: user.id,
      title: template.title,
      message: template.message,
      createdAt: new Date(currentDate.getTime() - ((i * 0.4) * 24 * 60 * 60 * 1000)).toISOString(),
      read: i % 4 === 0,
      type: template.type
    });
  }

  const activities: ActivityLog[] = [
    { id: "act-1", userId: "user-lib-1", userName: "Sarah Jenkins", userRole: Role.librarian, action: "System Activation", details: "Seeding complete with 312 CSV books, 1000 borrows, 100 favorites.", timestamp: new Date().toISOString() },
    { id: "act-2", userId: "user-lib-1", userName: "Sarah Jenkins", userRole: Role.librarian, action: "Settings Update", details: "Established fine parameters to $1.50 per day.", timestamp: new Date().toISOString() }
  ];

  return {
    users,
    books,
    borrowRecords,
    announcements,
    notifications,
    activities,
    categories,
    favorites
  };
}
