import { Express } from "express";
import db from "../db";

export function registerRoutes(app: Express) {
  // Auth basic (Demo only, should use JWT in production)
  app.post("/api/login", (req, res) => {
    const { email, password } = req.body;
    const user: any = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (user && user.password === password) {
      const { password, ...safeUser } = user;
      res.json(safeUser);
    } else {
      res.status(401).json({ error: "Invalid credentials" });
    }
  });

  // Dashboard Stats
  app.get("/api/dashboard/stats", (req, res) => {
    try {
      const totalMembers = db.prepare('SELECT count(*) as count FROM members').get() as any;
      const memberStatus = db.prepare('SELECT status, count(*) as count FROM members GROUP BY status').all() as any[];
      
      const activeLoans = db.prepare("SELECT count(*) as count FROM loans WHERE status = 'disbursed'").get() as any;
      const loanStatus = db.prepare('SELECT status, count(*) as count FROM loans GROUP BY status').all() as any[];
      
      const totalSavings = db.prepare('SELECT sum(balance) as total FROM savings_accounts').get() as any;
      const savingsStats = db.prepare(`
        SELECT 
          COUNT(*) as totalAccounts,
          COUNT(CASE WHEN balance > 0 THEN 1 END) as activeAccounts,
          SUM(COALESCE(balance, 0)) as totalBalance
        FROM savings_accounts
      `).get() as any;

      const dailyStats = db.prepare(`
        SELECT 
          (
            COALESCE((SELECT SUM(amount_paid) FROM loan_installments WHERE date(paid_at) = date('now')), 0) +
            COALESCE((SELECT SUM(amount) FROM savings_transactions WHERE type = 'deposit' AND date(created_at) = date('now')), 0)
          ) as totalVolume,
          (
            COALESCE((SELECT COUNT(*) FROM loan_installments WHERE date(paid_at) = date('now')), 0) +
            COALESCE((SELECT COUNT(*) FROM savings_transactions WHERE type = 'deposit' AND date(created_at) = date('now')), 0)
          ) as itemCount
      `).get() as any;

      const portfolioSummary = db.prepare(`
        SELECT 
          SUM(CASE WHEN status = 'disbursed' THEN COALESCE(principal_amount, 0) ELSE 0 END) as totalDisbursed,
          SUM(CASE WHEN status = 'disbursed' THEN COALESCE(total_payable, 0) ELSE 0 END) as totalPayable,
          (SELECT SUM(COALESCE(amount_paid, 0)) FROM loan_installments i JOIN loans l ON i.loan_id = l.id WHERE l.status = 'disbursed') as totalPaid
        FROM loans
      `).get() as any;

      const recentTransactions = db.prepare(`
        SELECT * FROM (
          SELECT 
            m.name as memberName,
            li.amount_paid as amount,
            'LOAN PAYMENT' as type,
            li.paid_at as date,
            'success' as status
          FROM loan_installments li
          JOIN loans l ON li.loan_id = l.id
          JOIN members m ON l.member_id = m.id
          WHERE li.status = 'paid'
          
          UNION ALL
          
          SELECT 
            m.name as memberName,
            st.amount,
            upper(st.type) || ' (SAVINGS)' as type,
            st.created_at as date,
            'success' as status
          FROM savings_transactions st
          JOIN savings_accounts sa ON st.account_id = sa.id
          JOIN members m ON sa.member_id = m.id
        )
        ORDER BY date DESC
        LIMIT 10
      `).all();

      res.json({
        totalMembers: totalMembers.count,
        memberStatus: memberStatus,
        activeLoans: activeLoans.count,
        loanStatus: loanStatus,
        totalSavings: totalSavings.total || 0,
        savingsStats: savingsStats,
        dailyCollection: dailyStats.totalVolume || 0,
        dailyCount: dailyStats.itemCount || 0,
        portfolioSummary: {
          totalDisbursed: portfolioSummary.totalDisbursed || 0,
          totalOutstanding: (portfolioSummary.totalPayable || 0) - (portfolioSummary.totalPaid || 0)
        },
        recentTransactions: recentTransactions
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch stats" });
    }
  });

  // Members
  app.get("/api/members", (req, res) => {
    const members = db.prepare('SELECT * FROM members ORDER BY created_at DESC').all();
    res.json(members);
  });

  app.get("/api/somitis", (req, res) => {
    const somitis = db.prepare(`
      SELECT 
        CASE WHEN somiti_name IS NULL OR somiti_name = '' THEN 'General' ELSE somiti_name END as somiti_name, 
        COUNT(*) as member_count 
      FROM members 
      GROUP BY CASE WHEN somiti_name IS NULL OR somiti_name = '' THEN 'General' ELSE somiti_name END
    `).all() as { somiti_name: string, member_count: number }[];
    res.json(somitis);
  });

  app.get("/api/somitis/total-members", (req, res) => {
    const total = db.prepare("SELECT COUNT(*) as count FROM members").get() as { count: number };
    res.json(total);
  });

  app.get("/api/somitis/:name/members", (req, res) => {
    const { name } = req.params;
    try {
      let condition = "";
      if (name === 'all') {
        condition = "1=1";
      } else if (name === 'General') {
        condition = "(somiti_name IS NULL OR somiti_name = '' OR somiti_name = 'General')";
      } else {
        condition = "somiti_name = ?";
      }
      
      const query = `
        SELECT 
          m.id, 
          m.name, 
          m.membership_no,
          m.somiti_name,
          COALESCE(sa.balance, 0) as savings_balance,
          (
            SELECT SUM(l.total_payable) 
            FROM loans l 
            WHERE l.member_id = m.id AND l.status = 'disbursed'
          ) as total_loan_payable,
          (
            SELECT SUM(li.amount_paid) 
            FROM loan_installments li 
            JOIN loans l2 ON li.loan_id = l2.id 
            WHERE l2.member_id = m.id AND l2.status = 'disbursed'
          ) as total_loan_paid,
          (
            SELECT principal_amount FROM loans l3 
            WHERE l3.member_id = m.id AND l3.status = 'disbursed' 
            ORDER BY l3.disbursed_at DESC LIMIT 1
          ) as active_loan_principal,
          (
            SELECT disbursed_at FROM loans l4 
            WHERE l4.member_id = m.id AND l4.status = 'disbursed' 
            ORDER BY l4.disbursed_at DESC LIMIT 1
          ) as active_loan_disbursed_at
        FROM members m
        LEFT JOIN savings_accounts sa ON m.id = sa.member_id
        WHERE ${condition}
      `;

      const summary = (name === 'all' || name === 'General') 
        ? db.prepare(query).all() 
        : db.prepare(query).all(name);

      const result = summary.map(m => ({
        id: m.id,
        name: m.name,
        membership_no: m.membership_no,
        somiti_name: m.somiti_name,
        savings_balance: m.savings_balance,
        outstanding_loan: (m.total_loan_payable || 0) - (m.total_loan_paid || 0),
        active_loan_principal: m.active_loan_principal,
        active_loan_disbursed_at: m.active_loan_disbursed_at
      }));

      res.json(result);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch somiti member summary" });
    }
  });

  app.post("/api/savings/deposit", (req, res) => {
    const { member_id, amount, note } = req.body;
    try {
      const account = db.prepare("SELECT id, balance FROM savings_accounts WHERE member_id = ?").get(member_id) as { id: number, balance: number } | undefined;
      
      if (!account) {
        return res.status(404).json({ error: "Savings account not found" });
      }

      const newBalance = Number(account.balance) + Number(amount);

      db.transaction(() => {
        db.prepare(`
          INSERT INTO savings_transactions (account_id, type, amount, balance_after, description, created_by)
          VALUES (?, 'deposit', ?, ?, ?, ?)
        `).run(account.id, amount, newBalance, note || 'Somiti Collection', 1);

        db.prepare(`
          UPDATE savings_accounts 
          SET balance = ?
          WHERE id = ?
        `).run(newBalance, account.id);
      })();

      res.json({ success: true });
    } catch (error) {
      console.error("Deposit error:", error);
      res.status(500).json({ error: "Failed to process deposit" });
    }
  });

  app.get("/api/members/:id/next-installment", (req, res) => {
    const { id } = req.params;
    const installment = db.prepare(`
      SELECT li.*, m.name as member_name, m.phone, l.loan_no, m.somiti_name,
             l.principal_amount, l.total_payable, l.disbursed_at
      FROM loan_installments li
      JOIN loans l ON li.loan_id = l.id
      JOIN members m ON l.member_id = m.id
      WHERE l.member_id = ? AND li.status IN ('unpaid', 'partial') AND l.status = 'disbursed'
      ORDER BY li.due_date ASC
      LIMIT 1
    `).get(id);
    
    if (!installment) {
      return res.status(404).json({ error: "No pending installments found" });
    }
    res.json(installment);
  });

  app.post("/api/installments/pay", (req, res) => {
    const { installment_id, amount_paid, penalty_amount, payment_method, note } = req.body;
    try {
      db.transaction(() => {
        const installment: any = db.prepare('SELECT * FROM loan_installments WHERE id = ?').get(installment_id);
        if (!installment) {
          throw new Error("Installment not found");
        }

        const newPaidAmount = Number(installment.amount_paid) + Number(amount_paid);
        const status = newPaidAmount >= Number(installment.amount_due) ? 'paid' : 'partial';

        // Update installment
        db.prepare(`
          UPDATE loan_installments 
          SET amount_paid = ?, 
              penalty_amount = penalty_amount + ?,
              status = ?,
              paid_at = datetime('now')
          WHERE id = ?
        `).run(newPaidAmount, penalty_amount || 0, status, installment_id);

        // Record repayment
        db.prepare(`
          INSERT INTO loan_repayments (loan_id, installment_id, amount_paid, penalty_paid, payment_date, payment_method, note)
          VALUES (?, ?, ?, ?, datetime('now'), ?, ?)
        `).run(installment.loan_id, installment_id, amount_paid, penalty_amount || 0, payment_method || 'cash', note || '');

        // Auto close loan if all installments paid
        if (status === 'paid') {
          const remaining = db.prepare("SELECT COUNT(*) as count FROM loan_installments WHERE loan_id = ? AND status != 'paid'").get(installment.loan_id) as any;
          if (remaining.count === 0) {
            db.prepare("UPDATE loans SET status = 'closed' WHERE id = ?").run(installment.loan_id);
          }
        }
      })();
      res.json({ success: true });
    } catch (error: any) {
      console.error("Installment payment error:", error);
      res.status(500).json({ error: error.message || "Failed to process payment" });
    }
  });

  app.post("/api/members", (req, res) => {
    const { name, nid, phone, address, guardian_name, photo_url, somiti_name } = req.body;
    const membership_no = `MEM-${Date.now()}`;
    try {
      const result = db.prepare(`
        INSERT INTO members (membership_no, name, nid, phone, address, guardian_name, photo_url, somiti_name, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active')
      `).run(membership_no, name, nid, phone, address, guardian_name, photo_url, somiti_name || 'General');
      
      const memberId = result.lastInsertRowid;
      // Auto create savings account
      const account_no = `SAV-${memberId}-${Math.floor(Math.random() * 1000)}`;
      db.prepare('INSERT INTO savings_accounts (member_id, account_no) VALUES (?, ?)').run(memberId, account_no);
      
      res.json({ id: memberId, membership_no });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.patch("/api/members/:id/status", (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    try {
      db.prepare('UPDATE members SET status = ? WHERE id = ?').run(status, id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Savings
  app.get("/api/savings", (req, res) => {
    const savings = db.prepare(`
      SELECT s.*, m.name as member_name, m.membership_no
      FROM savings_accounts s 
      JOIN members m ON s.member_id = m.id
    `).all();
    res.json(savings);
  });

  app.post("/api/savings/transaction", (req, res) => {
    const { account_id, type, amount, description, user_id } = req.body;
    
    db.transaction(() => {
      const account: any = db.prepare('SELECT balance FROM savings_accounts WHERE id = ?').get(account_id);
      let newBalance = Number(account.balance);
      
      if (type === 'deposit') {
        newBalance += Number(amount);
      } else {
        if (newBalance < amount) throw new Error("Insufficient balance");
        newBalance -= Number(amount);
      }
      
      db.prepare('UPDATE savings_accounts SET balance = ? WHERE id = ?').run(newBalance, account_id);
      db.prepare(`
        INSERT INTO savings_transactions (account_id, type, amount, balance_after, description, created_by)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(account_id, type, amount, newBalance, description, user_id);
    })();
    
    res.json({ success: true });
  });

  // Loans
  app.get("/api/loans", (req, res) => {
    const loans = db.prepare(`
      SELECT l.*, m.name as member_name, m.membership_no
      FROM loans l 
      JOIN members m ON l.member_id = m.id
    `).all();
    res.json(loans);
  });

  app.post("/api/loans", (req, res) => {
    const { member_id, principal_amount, interest_rate, interest_type, duration_months } = req.body;
    const loan_no = `LN-${Date.now()}`;
    
    // Interest Calculation
    let total_payable = 0;
    let monthly_installment = 0;

    if (interest_type === 'flat') {
      const total_interest = (principal_amount * interest_rate * duration_months) / (12 * 100);
      total_payable = Number(principal_amount) + Number(total_interest);
      monthly_installment = total_payable / duration_months;
    } else {
      // Declining balance (EMI formula)
      const monthlyRate = interest_rate / (12 * 100);
      if (monthlyRate === 0) {
        monthly_installment = principal_amount / duration_months;
      } else {
        monthly_installment = (principal_amount * monthlyRate * Math.pow(1 + monthlyRate, duration_months)) / (Math.pow(1 + monthlyRate, duration_months) - 1);
      }
      total_payable = monthly_installment * duration_months;
    }

    try {
      db.transaction(() => {
        const result = db.prepare(`
          INSERT INTO loans (member_id, loan_no, principal_amount, interest_rate, interest_type, duration_months, total_payable, monthly_installment, status, disbursed_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'disbursed', CURRENT_TIMESTAMP)
        `).run(member_id, loan_no, principal_amount, interest_rate, interest_type, duration_months, total_payable, monthly_installment);
        
        const loanId = result.lastInsertRowid;
        
        // Generate Installments
        const installmentStmt = db.prepare(`
          INSERT INTO loan_installments (loan_id, installment_no, due_date, amount_due)
          VALUES (?, ?, ?, ?)
        `);
        
        for (let i = 1; i <= duration_months; i++) {
          const dueDate = new Date();
          dueDate.setMonth(dueDate.getMonth() + i);
          installmentStmt.run(loanId, i, dueDate.toISOString().split('T')[0], monthly_installment.toFixed(2));
        }
      })();
      
      res.json({ success: true, loan_no });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Installments Collection
  app.get("/api/loans/:id/installments", (req, res) => {
    const { id } = req.params;
    try {
      const installments = db.prepare(`
        SELECT i.*, l.loan_no, m.name as member_name
        FROM loan_installments i
        JOIN loans l ON i.loan_id = l.id
        JOIN members m ON l.member_id = m.id
        WHERE i.loan_id = ?
        ORDER BY i.installment_no ASC
      `).all(id);
      res.json(installments);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch installments" });
    }
  });

  app.get("/api/installments/due", (req, res) => {
    const { date } = req.query;
    const filterDate = date || new Date().toISOString().split('T')[0];
    
    const installments = db.prepare(`
        SELECT 
          i.*, 
          l.loan_no, 
          m.name as member_name,
          m.phone as phone,
          m.membership_no,
          m.somiti_name,
          l.monthly_installment,
          (i.amount_due - i.amount_paid) as balance_due
        FROM loan_installments i
        JOIN loans l ON i.loan_id = l.id
        JOIN members m ON l.member_id = m.id
        WHERE i.status != 'paid' AND i.due_date <= ?
        ORDER BY m.somiti_name ASC, i.due_date ASC
    `).all(filterDate);
    res.json(installments);
  });

  app.post("/api/installments/collect", (req, res) => {
    const { installment_id, amount_paid, penalty_amount } = req.body;
    try {
      db.transaction(() => {
        const installment: any = db.prepare('SELECT * FROM loan_installments WHERE id = ?').get(installment_id);
        if (!installment) throw new Error("Installment not found");

        const newPaidAmount = Number(installment.amount_paid) + Number(amount_paid);
        const status = newPaidAmount >= Number(installment.amount_due) ? 'paid' : 'partial';

        db.prepare(`
          UPDATE loan_installments 
          SET amount_paid = ?, 
              penalty_amount = penalty_amount + ?, 
              status = ?, 
              paid_at = datetime('now')
          WHERE id = ?
        `).run(newPaidAmount, penalty_amount || 0, status, installment_id);

        // Record repayment
        db.prepare(`
          INSERT INTO loan_repayments (loan_id, installment_id, amount_paid, penalty_paid, payment_date, payment_method, note)
          VALUES (?, ?, ?, ?, datetime('now'), 'cash', ?)
        `).run(installment.loan_id, installment_id, amount_paid, penalty_amount || 0, 'Direct Collection');

        // Auto close loan if all installments paid
        if (status === 'paid') {
          const remaining = db.prepare("SELECT COUNT(*) as count FROM loan_installments WHERE loan_id = ? AND status != 'paid'").get(installment.loan_id) as any;
          if (remaining.count === 0) {
            db.prepare("UPDATE loans SET status = 'closed' WHERE id = ?").run(installment.loan_id);
          }
        }
      })();
      res.json({ success: true });
    } catch (error: any) {
      console.error("Installment collection error:", error);
      res.status(400).json({ error: error.message });
    }
  });

  // Reports
  app.get("/api/reports/loan-portfolio", (req, res) => {
    try {
      const summary = db.prepare(`
        SELECT 
          SUM(CASE WHEN status = 'disbursed' THEN principal_amount ELSE 0 END) as totalDisbursed,
          SUM(CASE WHEN status = 'disbursed' THEN total_payable ELSE 0 END) as totalPayable,
          (SELECT SUM(amount_paid) FROM loan_installments i JOIN loans l ON i.loan_id = l.id WHERE l.status = 'disbursed') as totalPaid
        FROM loans
      `).get() as any;

      const breakdown = db.prepare(`
        SELECT 
          status, 
          COUNT(*) as count, 
          SUM(principal_amount) as totalPrincipal 
        FROM loans 
        GROUP BY status
      `).all();

      res.json({
        totalDisbursed: summary.totalDisbursed || 0,
        totalOutstanding: (summary.totalPayable || 0) - (summary.totalPaid || 0),
        statusBreakdown: breakdown
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to generate report" });
    }
  });

  // Collection History (Repayments)
  app.get("/api/collections/history", (req, res) => {
    const { startDate, endDate, memberId } = req.query;
    try {
      let query = `
        SELECT 
          lr.*, 
          m.name as member_name, 
          m.membership_no,
          l.loan_no,
          li.installment_no
        FROM loan_repayments lr
        JOIN loans l ON lr.loan_id = l.id
        JOIN members m ON l.member_id = m.id
        JOIN loan_installments li ON lr.installment_id = li.id
        WHERE 1=1
      `;
      const params: any[] = [];

      if (startDate) {
        query += " AND date(lr.payment_date) >= ?";
        params.push(startDate);
      }
      if (endDate) {
        query += " AND date(lr.payment_date) <= ?";
        params.push(endDate);
      }
      if (memberId) {
        query += " AND l.member_id = ?";
        params.push(memberId);
      }

      query += " ORDER BY lr.payment_date DESC";

      const history = db.prepare(query).all(...params);
      res.json(history);
    } catch (error) {
      console.error("Fetch collection history error:", error);
      res.status(500).json({ error: "Failed to fetch collection history" });
    }
  });

  // Accounting
  app.get("/api/accounting/accounts", (req, res) => {
    const accounts = db.prepare('SELECT * FROM chart_of_accounts').all();
    res.json(accounts);
  });

  app.post("/api/accounting/voucher", (req, res) => {
    const { date, description, type, details, user_id } = req.body; // details: [{account_id, debit, credit}]
    const voucher_no = `VOU-${Date.now()}`;
    
    try {
      db.transaction(() => {
        const result = db.prepare('INSERT INTO vouchers (voucher_no, date, description, type, created_by) VALUES (?, ?, ?, ?, ?)')
            .run(voucher_no, date, description, type, user_id);
        const voucherId = result.lastInsertRowid;
        
        const stmt = db.prepare('INSERT INTO voucher_details (voucher_id, account_id, debit, credit) VALUES (?, ?, ?, ?)');
        details.forEach((d: any) => stmt.run(voucherId, d.account_id, d.debit, d.credit));
      })();
      res.json({ success: true, voucher_no });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });
}
