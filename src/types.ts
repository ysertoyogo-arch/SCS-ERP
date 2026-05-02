export interface User {
    id: number;
    name: string;
    email: string;
    role: 'admin' | 'manager' | 'field_officer';
}

export interface Member {
    id: number;
    membership_no: string;
    name: string;
    nid: string;
    phone: string;
    address: string;
    guardian_name: string;
    somiti_name?: string;
    status: 'pending' | 'active' | 'rejected' | 'cancelled';
    photo_url?: string;
    created_at: string;
}

export interface SavingsAccount {
    id: number;
    member_id: number;
    member_name?: string;
    account_no: string;
    balance: number;
    created_at: string;
}

export interface Loan {
    id: number;
    member_id: number;
    member_name?: string;
    loan_no: string;
    principal_amount: number;
    interest_rate: number;
    interest_type: 'flat' | 'declining';
    duration_months: number;
    total_payable: number;
    monthly_installment: number;
    status: 'applied' | 'approved' | 'disbursed' | 'rejected' | 'closed';
    disbursed_at?: string;
    created_at: string;
}

export interface Account {
    id: number;
    code: string;
    name: string;
    type: 'asset' | 'liability' | 'equity' | 'income' | 'expense';
}

export interface StatusCount {
    status: string;
    count: number;
}

export interface SavingsStats {
    totalAccounts: number;
    activeAccounts: number;
    totalBalance: number;
}

export interface RecentTransaction {
    memberName: string;
    amount: number;
    type: string;
    date: string;
    status: 'success' | 'pending' | 'failed';
}

export interface DashboardStats {
    totalMembers: number;
    memberStatus: StatusCount[];
    activeLoans: number;
    loanStatus: StatusCount[];
    totalSavings: number;
    savingsStats: SavingsStats;
    dailyCollection: number;
    dailyCount: number;
    portfolioSummary: {
        totalDisbursed: number;
        totalOutstanding: number;
    };
    recentTransactions: RecentTransaction[];
}

export interface LoanInstallment {
    id: number;
    loan_id: number;
    loan_no?: string;
    member_name?: string;
    somiti_name?: string;
    phone?: string;
    installment_no: number;
    due_date: string;
    amount_due: number;
    amount_paid: number;
    penalty_amount: number;
    balance_due?: number;
    status: 'unpaid' | 'partial' | 'paid';
    paid_at?: string;
}
