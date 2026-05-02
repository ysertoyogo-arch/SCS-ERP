import Database from 'better-sqlite3';
import { readFileSync } from 'fs';
import { join } from 'path';

const dbPath = join(process.cwd(), 'data.db');
const db = new Database(dbPath);

// Initialize schema
const schema = readFileSync(join(process.cwd(), 'src/db/schema.sql'), 'utf-8');
db.exec(schema);

// Migration: Ensure photo_url column exists in members table
try {
    db.prepare("SELECT photo_url FROM members LIMIT 1").get();
} catch (e) {
    console.log("Adding photo_url column to members table...");
    db.prepare("ALTER TABLE members ADD COLUMN photo_url TEXT").run();
}

// Migration: Ensure somiti_name column exists in members table
try {
    db.prepare("SELECT somiti_name FROM members LIMIT 1").get();
} catch (e) {
    console.log("Adding somiti_name column to members table...");
    db.prepare("ALTER TABLE members ADD COLUMN somiti_name TEXT DEFAULT 'General'").run();
}

// Add initial admin if not exists
const adminCount = db.prepare('SELECT count(*) as count FROM users').get() as { count: number };
if (adminCount.count === 0) {
    db.prepare(`
        INSERT INTO users (name, email, password, role) 
        VALUES (?, ?, ?, ?)
    `).run('System Admin', 'admin@microfinance.org', 'admin123', 'admin');
    
    // Add Chart of Accounts
    const accounts = [
        ['1000', 'Cash in Hand', 'asset'],
        ['1100', 'Cash at Bank', 'asset'],
        ['1200', 'Loan Portfolio', 'asset'],
        ['2000', 'Savings Deposits', 'liability'],
        ['3000', 'Capital/Equity', 'equity'],
        ['4000', 'Interest Income', 'income'],
        ['4100', 'Membership Fees', 'income'],
        ['5000', 'Salaries', 'expense'],
        ['5100', 'Office Rent', 'expense'],
    ];
    
    const stmt = db.prepare('INSERT INTO chart_of_accounts (code, name, type) VALUES (?, ?, ?)');
    accounts.forEach(acc => stmt.run(acc[0], acc[1], acc[2]));

    console.log('Database initialized with admin and chart of accounts.');
}

export default db;
