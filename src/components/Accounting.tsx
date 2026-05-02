import React, { useState, useEffect, useRef } from 'react';
import { BookText, Plus, Search, FileText, ArrowRight, X, Edit2, Trash2, History, Printer } from 'lucide-react';
import { Account } from '../types';

interface Voucher {
    id: string;
    type: 'debit' | 'credit';
    date: string;
    accountId: string;
    amount: number;
    ref: string;
}

export default function Accounting() {
    const [accounts, setAccounts] = useState<Account[]>([]);
    const [vouchers, setVouchers] = useState<Voucher[]>([
        { id: '1', type: 'debit', date: '2024-05-01', accountId: '1', amount: 1200.50, ref: 'VOUCH-4921' },
        { id: '2', type: 'credit', date: '2024-05-02', accountId: '4', amount: 5000.00, ref: 'VOUCH-8812' }
    ]);
    const [showModal, setShowModal] = useState(false);
    const [isAddingAccount, setIsAddingAccount] = useState(false);
    const [newAccountData, setNewAccountData] = useState({ code: '', name: '', type: 'expense' as Account['type'] });
    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
    const [activeSection, setActiveSection] = useState<'income-expense' | 'received-payment' | 'balance-sheet' | 'report' | null>(null);
    const [viewMode, setViewMode] = useState<'daily' | 'monthly'>('daily');
    const [rpViewMode, setRpViewMode] = useState<'daily' | 'monthly'>('daily');
    const [showWorksheet, setShowWorksheet] = useState(false);
    const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().substring(0, 7)); // YYYY-MM
    const [voucherType, setVoucherType] = useState<'debit' | 'credit' | null>(null);
    const [editingVoucher, setEditingVoucher] = useState<Voucher | null>(null);
    const printRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const monthStr = selectedDate.substring(0, 7);
        setSelectedMonth(monthStr);
    }, [selectedDate]);

    const handleCreateAccount = (e: React.FormEvent) => {
        e.preventDefault();
        const newAcc: Account = {
            id: Math.random().toString(36).substr(2, 9),
            ...newAccountData
        };
        setAccounts(prev => [...prev, newAcc]);
        setFormData(prev => ({ ...prev, accountId: newAcc.id }));
        setIsAddingAccount(false);
        setNewAccountData({ code: '', name: '', type: 'expense' });
    };
    const [formData, setFormData] = useState({
        date: new Date().toISOString().split('T')[0],
        accountId: '',
        amount: ''
    });
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        fetchAccounts();
    }, []);

    const fetchAccounts = async () => {
        const res = await fetch('/api/accounting/accounts');
        const data = await res.json();
        setAccounts(data);
    };

    const [postingStatus, setPostingStatus] = useState<string | null>(null);

    const handlePostVoucher = (e: React.FormEvent) => {
        e.preventDefault();
        const amt = parseFloat(formData.amount);
        if (isNaN(amt) || !formData.accountId) return;

        if (editingVoucher) {
            setVouchers(prev => prev.map(v => v.id === editingVoucher.id ? {
                ...v,
                date: formData.date,
                accountId: formData.accountId,
                amount: amt
            } : v));
            setPostingStatus('Entry Updated Successfully');
        } else {
            const newVoucher: Voucher = {
                id: Math.random().toString(36).substr(2, 9),
                type: voucherType!,
                date: formData.date,
                accountId: formData.accountId,
                amount: amt,
                ref: `VOUCH-${Math.floor(Math.random() * 10000)}`
            };
            setVouchers(prev => [newVoucher, ...prev]);
            setPostingStatus('Voucher Posted to Ledger');
        }

        setTimeout(() => setPostingStatus(null), 3000);
        setShowModal(false);
        setEditingVoucher(null);
        resetForm();
    };

    const resetForm = () => {
        setFormData({
            date: selectedDate,
            accountId: '',
            amount: ''
        });
    };

    const handleEditVoucher = (v: Voucher) => {
        setEditingVoucher(v);
        setVoucherType(v.type);
        setFormData({
            date: v.date,
            accountId: v.accountId,
            amount: v.amount.toString()
        });
        setShowModal(true);
    };

    const handleEndDayClosing = () => {
        // Find next date
        const nextDate = new Date(selectedDate);
        nextDate.setDate(nextDate.getDate() + 1);
        const nextDateStr = nextDate.toISOString().split('T')[0];
        
        // Update selected date to next day
        setSelectedDate(nextDateStr);
        
        // Reset form to next day
        setFormData(prev => ({
            ...prev,
            date: nextDateStr
        }));
    };

    const handlePrint = () => {
        window.print();
    };

    const totalCredit = vouchers.filter(v => v.type === 'credit').reduce((sum, v) => sum + (v.amount || 0), 0);
    const totalDebit = vouchers.filter(v => v.type === 'debit').reduce((sum, v) => sum + (v.amount || 0), 0);
    const netBalance = totalCredit - totalDebit;

    const getAggregatedData = (type: 'credit' | 'debit', mode: 'daily' | 'monthly') => {
        const filtered = vouchers.filter(v => {
            const isType = v.type === type;
            const matchesDate = mode === 'daily' ? v.date === selectedDate : v.date.startsWith(selectedMonth);
            return isType && matchesDate;
        });

        const aggregation: Record<string, number> = {};
        filtered.forEach(v => {
            aggregation[v.accountId] = (aggregation[v.accountId] || 0) + v.amount;
        });

        return Object.entries(aggregation).map(([accountId, amount]) => ({
            accountId,
            amount
        })).sort((a, b) => b.amount - a.amount);
    };

    const worksheetCredits = getAggregatedData('credit', viewMode);
    const worksheetDebits = getAggregatedData('debit', viewMode);

    return (
        <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500 min-h-[80vh] relative">
            {/* Folder Selection Dashboard */}
            {!activeSection ? (
                <div className="flex flex-col items-center justify-center space-y-12 py-20">
                    <div className="text-center space-y-2">
                        <h1 className="text-4xl font-black text-slate-900 tracking-tighter uppercase">Accounting Terminal</h1>
                        <p className="text-slate-500 font-medium uppercase tracking-[0.2em] text-[10px]">Institutional Governance & Financial Analysis</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 w-full max-w-7xl px-4">
                        <button 
                            onClick={() => setActiveSection('income-expense')}
                            className="group relative bg-white p-8 rounded-[2rem] border-2 border-slate-200 shadow-xl transition-all hover:scale-[1.03] hover:border-sky-500 hover:shadow-sky-200/50 text-left flex flex-col items-center justify-center gap-4"
                        >
                            <div className="w-16 h-16 bg-sky-50 text-sky-600 rounded-2xl flex items-center justify-center shadow-inner group-hover:bg-sky-600 group-hover:text-white transition-all duration-500">
                                <FileText size={32} className="group-hover:rotate-12 transition-transform" />
                            </div>
                            <div className="text-center space-y-1">
                                <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest">Income Expense</h3>
                                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-[0.1em] group-hover:text-sky-500">Worksheet Analysis</p>
                            </div>
                        </button>

                        <button 
                            onClick={() => setActiveSection('received-payment')}
                            className="group relative bg-white p-8 rounded-[2rem] border-2 border-slate-200 shadow-xl transition-all hover:scale-[1.03] hover:border-emerald-500 hover:shadow-emerald-200/50 text-left flex flex-col items-center justify-center gap-4"
                        >
                            <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center shadow-inner group-hover:bg-emerald-600 group-hover:text-white transition-all duration-500">
                                <BookText size={32} className="group-hover:-rotate-12 transition-transform" />
                            </div>
                            <div className="text-center space-y-1">
                                <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest">Received Payment</h3>
                                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-[0.1em] group-hover:text-emerald-500">Voucher Journal</p>
                            </div>
                        </button>

                        <button 
                            onClick={() => setActiveSection('balance-sheet')}
                            className="group relative bg-white p-8 rounded-[2rem] border-2 border-slate-200 shadow-xl transition-all hover:scale-[1.03] hover:border-violet-500 hover:shadow-violet-200/50 text-left flex flex-col items-center justify-center gap-4"
                        >
                            <div className="w-16 h-16 bg-violet-50 text-violet-600 rounded-2xl flex items-center justify-center shadow-inner group-hover:bg-violet-600 group-hover:text-white transition-all duration-500">
                                <Search size={32} className="group-hover:scale-110 transition-transform" />
                            </div>
                            <div className="text-center space-y-1">
                                <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest">Balance Sheet</h3>
                                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-[0.1em] group-hover:text-violet-500">Financial Position</p>
                            </div>
                        </button>

                        <button 
                            onClick={() => setActiveSection('report')}
                            className="group relative bg-white p-8 rounded-[2rem] border-2 border-slate-200 shadow-xl transition-all hover:scale-[1.03] hover:border-amber-500 hover:shadow-amber-200/50 text-left flex flex-col items-center justify-center gap-4"
                        >
                            <div className="w-16 h-16 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center shadow-inner group-hover:bg-amber-600 group-hover:text-white transition-all duration-500">
                                <History size={32} className="group-hover:rotate-12 transition-transform" />
                            </div>
                            <div className="text-center space-y-1">
                                <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest">Reporting</h3>
                                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-[0.1em] group-hover:text-amber-500">Summarized Insights</p>
                            </div>
                        </button>
                    </div>

                            <div className="pt-12">
                                {postingStatus ? (
                                    <div className="px-6 py-3 bg-emerald-600 text-white rounded-2xl flex items-center gap-4 shadow-xl border border-emerald-500 animate-bounce">
                                        <div className="w-2 h-2 bg-white rounded-full" />
                                        <span className="text-[10px] font-black uppercase tracking-[0.2em]">{postingStatus}</span>
                                    </div>
                                ) : (
                                    <div className="px-6 py-3 bg-slate-900 text-white rounded-2xl flex items-center gap-4 shadow-xl border border-slate-800">
                                        <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                                        <span className="text-[10px] font-black uppercase tracking-[0.2em]">Live Financial Audit Stream Active</span>
                                    </div>
                                )}
                            </div>
                </div>
            ) : (
                <>
                    <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-6 print:hidden">
                        <div className="flex items-center gap-4">
                            <button 
                                onClick={() => { setActiveSection(null); setShowWorksheet(false); }}
                                className="p-3 bg-slate-100 text-slate-600 rounded-2xl hover:bg-slate-900 hover:text-white transition-all shadow-sm group"
                                title="Back to Folders"
                            >
                                <X size={20} className="group-hover:rotate-90 transition-transform" />
                            </button>
                            <div>
                                <h1 className="text-3xl font-black text-slate-900 tracking-tighter uppercase mb-1">
                                    {activeSection === 'income-expense' ? 'Income Expense Ledger' : 
                                     activeSection === 'received-payment' ? 'Voucher Management' :
                                     activeSection === 'balance-sheet' ? 'Balance Sheet Analysis' : 'Reporting Terminal'}
                                </h1>
                                <p className="text-slate-500 text-sm font-medium">Inside {activeSection?.replace('-', ' ')} module</p>
                            </div>
                        </div>

                        <div className="flex flex-wrap bg-slate-200/50 p-1.5 rounded-2xl border border-slate-200/80 w-fit gap-1">
                            <button 
                                onClick={() => { setActiveSection('income-expense'); setShowWorksheet(false); }}
                                className={`px-6 py-2.5 rounded-xl text-[10px] font-black transition-all flex items-center gap-2 ${
                                    activeSection === 'income-expense' 
                                        ? 'bg-slate-900 text-white shadow-xl' 
                                        : 'text-slate-500 hover:bg-slate-300/30'
                                }`}
                            >
                                <FileText size={14} className="text-sky-400" />
                                INCOME EXPENSE
                            </button>
                            <button 
                                onClick={() => { setActiveSection('received-payment'); setShowWorksheet(false); }}
                                className={`px-6 py-2.5 rounded-xl text-[10px] font-black transition-all flex items-center gap-2 ${
                                    activeSection === 'received-payment' 
                                        ? 'bg-slate-900 text-white shadow-xl' 
                                        : 'text-slate-500 hover:bg-slate-300/30'
                                }`}
                            >
                                <BookText size={14} className="text-emerald-400" />
                                RECEIVED PAYMENT
                            </button>
                            <button 
                                onClick={() => { setActiveSection('balance-sheet'); setShowWorksheet(false); }}
                                className={`px-6 py-2.5 rounded-xl text-[10px] font-black transition-all flex items-center gap-2 ${
                                    activeSection === 'balance-sheet' 
                                        ? 'bg-slate-900 text-white shadow-xl' 
                                        : 'text-slate-500 hover:bg-slate-300/30'
                                }`}
                            >
                                <Search size={14} className="text-violet-400" />
                                BALANCE SHEET
                            </button>
                            <button 
                                onClick={() => { setActiveSection('report'); setShowWorksheet(false); }}
                                className={`px-6 py-2.5 rounded-xl text-[10px] font-black transition-all flex items-center gap-2 ${
                                    activeSection === 'report' 
                                        ? 'bg-slate-900 text-white shadow-xl' 
                                        : 'text-slate-500 hover:bg-slate-300/30'
                                }`}
                            >
                                <History size={14} className="text-amber-400" />
                                REPORTING
                            </button>
                        </div>
                    </div>

                    {activeSection === 'income-expense' && (
                        <div className="space-y-8 animate-in fade-in slide-in-from-top-4 duration-500">
                            <div className="flex items-center justify-between">
                                <div className="bg-slate-100 p-1 rounded-2xl border border-slate-200 flex items-center gap-2 w-fit">
                                    <button 
                                        onClick={() => setViewMode('daily')}
                                        className={`px-8 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${viewMode === 'daily' ? 'bg-white shadow-lg shadow-sky-100 text-sky-600 scale-[1.02] border border-sky-100' : 'text-slate-400 hover:text-slate-600'}`}
                                    >
                                        <History size={14} className="inline mr-2" />
                                        Daily Analysis
                                    </button>
                                    <button 
                                        onClick={() => setViewMode('monthly')}
                                        className={`px-8 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${viewMode === 'monthly' ? 'bg-white shadow-lg shadow-sky-100 text-sky-600 scale-[1.02] border border-sky-100' : 'text-slate-400 hover:text-slate-600'}`}
                                    >
                                        <BookText size={14} className="inline mr-2" />
                                        Monthly Matrix
                                    </button>
                                </div>
                                <div className="flex items-center gap-3">
                                    <div className="bg-white px-4 py-2 rounded-xl border border-slate-200 flex items-center gap-3">
                                        <Search size={14} className="text-slate-400" />
                                        <input type="text" placeholder="Filter ledger..." className="bg-transparent border-0 outline-none text-xs font-bold w-32" />
                                    </div>
                                    <button onClick={handlePrint} className="p-2.5 bg-slate-900 text-white rounded-xl hover:bg-slate-800 transition-all shadow-xl">
                                        <Printer size={18} />
                                    </button>
                                </div>
                            </div>

                            {/* Financial Status Summary */}
                            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                                <div className="bg-white p-6 rounded-2xl border-2 border-slate-100 shadow-sm">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3">
                                        {viewMode === 'daily' ? 'Daily Receipts' : 'Monthly Receipts'}
                                    </p>
                                    <h2 className="text-3xl font-black text-emerald-600 tracking-tighter">
                                        ${worksheetCredits.reduce((sum, v) => sum + v.amount, 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                    </h2>
                                </div>
                                <div className="bg-white p-6 rounded-2xl border-2 border-slate-100 shadow-sm">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3">
                                        {viewMode === 'daily' ? 'Daily Payments' : 'Monthly Payments'}
                                    </p>
                                    <h2 className="text-3xl font-black text-rose-600 tracking-tighter">
                                        ${worksheetDebits.reduce((sum, v) => sum + v.amount, 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                    </h2>
                                </div>
                                <div className="bg-white p-6 rounded-2xl border-2 border-slate-100 shadow-sm">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3">Entry Count</p>
                                    <h2 className="text-3xl font-black text-slate-900 tracking-tighter">
                                        {vouchers.filter(v => (viewMode === 'daily' ? v.date === selectedDate : v.date.startsWith(selectedMonth))).length}
                                    </h2>
                                </div>
                                <div className="bg-slate-900 p-6 rounded-2xl shadow-2xl border-2 border-slate-800">
                                    <p className="text-[10px] font-bold text-sky-400 uppercase tracking-[0.2em] mb-3">
                                        {viewMode === 'daily' ? 'Daily Net' : 'Monthly Net'}
                                    </p>
                                    <h2 className="text-3xl font-black text-white tracking-tighter">
                                        ${(worksheetCredits.reduce((sum, v) => sum + v.amount, 0) - worksheetDebits.reduce((sum, v) => sum + v.amount, 0)).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                    </h2>
                                </div>
                            </div>

                            <div className="flex flex-col items-center justify-center py-10 bg-slate-50 rounded-[3rem] border-4 border-dashed border-slate-200">
                                <div className="relative">
                                    <div className="absolute -inset-4 bg-sky-200/50 rounded-full blur-2xl animate-pulse" />
                                    <button 
                                        onClick={() => setShowWorksheet(!showWorksheet)}
                                        className="relative group bg-white p-8 rounded-[2rem] border-2 border-slate-200 shadow-xl transition-all hover:scale-105 hover:border-sky-500 flex flex-col items-center gap-4"
                                    >
                                        <div className="bg-sky-100 text-sky-600 p-6 rounded-2xl group-hover:bg-sky-600 group-hover:text-white transition-colors duration-500">
                                            <FileText size={40} />
                                        </div>
                                        <div className="text-center">
                                            <h4 className="text-sm font-black uppercase tracking-[0.1em] text-slate-900">
                                                {showWorksheet ? 'Deactivate Worksheet Feed' : 'Generate Ledger Worksheet'}
                                            </h4>
                                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Excel-Grade Analysis Matrix</p>
                                        </div>
                                    </button>
                                </div>
                                {!showWorksheet && (
                                    <p className="mt-8 text-[10px] font-black text-slate-300 uppercase tracking-[0.3em]">Institutional Grade Audit Required for Worksheet Access</p>
                                )}
                            </div>

                            {showWorksheet && (
                                <div className="bg-white rounded-2xl shadow-2xl border-2 border-slate-200 overflow-hidden print:border-slate-900 animate-in zoom-in-95 duration-500">
                                    <div className="p-8 bg-slate-900 text-white flex items-center justify-between border-b-4 border-sky-500">
                                        <div>
                                            <h3 className="text-xl font-black uppercase tracking-[0.2em] flex items-center gap-3">
                                                <FileText className="text-sky-400" />
                                                Institutional Academic Income & Expense Worksheet
                                            </h3>
                                            <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mt-1">Excel-Grade General Ledger Analysis Matrix</p>
                                        </div>
                                        <div className="flex gap-4">
                                            <div className="px-4 py-2 border border-white/10 rounded-xl bg-white/5 text-right">
                                                <p className="text-[9px] text-slate-500 font-bold uppercase tracking-widest">Reporting Period</p>
                                                <p className="text-xs font-black text-sky-400 uppercase">
                                                    {viewMode === 'daily' 
                                                        ? new Date(selectedDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
                                                        : new Date(selectedMonth + '-01').toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                        <div className="grid grid-cols-1 lg:grid-cols-2 divide-x-2 divide-slate-200">
                            {/* Income Sheet (Left) */}
                            <div className="flex flex-col">
                                <div className="bg-emerald-50 px-6 py-4 border-b-2 border-slate-200">
                                    <h4 className="text-sm font-black text-emerald-800 uppercase tracking-widest">A. Operating Income / Receipts</h4>
                                </div>
                                <div className="min-h-[400px]">
                                    <table className="w-full text-[11px] font-bold">
                                        <thead>
                                            <tr className="bg-slate-100 border-b border-slate-200 font-black text-slate-400 uppercase tracking-tighter">
                                                <th className="px-6 py-3 text-left w-16">#CODE</th>
                                                <th className="px-6 py-3 text-left">PARTICULARS</th>
                                                <th className="px-6 py-3 text-right">AMOUNT ($)</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100 font-mono">
                                            {worksheetCredits.map((v) => {
                                            const acc = accounts.find(a => String(a.id) === String(v.accountId));
                                            return (
                                                <tr key={`cr-${v.accountId}`} className="hover:bg-slate-50 transition-colors">
                                                    <td className="px-6 py-3 text-slate-400">{acc?.code || '---'}</td>
                                                    <td className="px-6 py-3 text-slate-900 uppercase font-black">{acc?.name || 'VOUCHER ENTRY'}</td>
                                                    <td className="px-6 py-3 text-right text-emerald-600">{(v.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                                                </tr>
                                            )
                                            })}
                                            {/* Fill empty space like excel */}
                                            {Array.from({ length: Math.max(0, 10 - worksheetCredits.length) }).map((_, i) => (
                                                <tr key={`empty-l-${i}`} className="h-10">
                                                    <td className="px-6 py-3">&nbsp;</td>
                                                    <td className="px-6 py-3">&nbsp;</td>
                                                    <td className="px-6 py-3">&nbsp;</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            {/* Expense Sheet (Right) */}
                            <div className="flex flex-col">
                                <div className="bg-rose-50 px-6 py-4 border-b-2 border-slate-200">
                                    <h4 className="text-sm font-black text-rose-800 uppercase tracking-widest">B. Operating Expenses / Payments</h4>
                                </div>
                                <div className="min-h-[400px]">
                                    <table className="w-full text-[11px] font-bold">
                                        <thead>
                                            <tr className="bg-slate-100 border-b border-slate-200 font-black text-slate-400 uppercase tracking-tighter">
                                                <th className="px-6 py-3 text-left w-16">#CODE</th>
                                                <th className="px-6 py-3 text-left">PARTICULARS</th>
                                                <th className="px-6 py-3 text-right">AMOUNT ($)</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100 font-mono">
                                            {worksheetDebits.map((v) => {
                                            const acc = accounts.find(a => String(a.id) === String(v.accountId));
                                            return (
                                                <tr key={`dr-${v.accountId}`} className="hover:bg-slate-50 transition-colors">
                                                    <td className="px-6 py-3 text-slate-400">{acc?.code || '---'}</td>
                                                    <td className="px-6 py-3 text-slate-900 uppercase font-black">{acc?.name || 'VOUCHER ENTRY'}</td>
                                                    <td className="px-6 py-3 text-right text-rose-600">{(v.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                                                </tr>
                                            )
                                            })}
                                            {/* Fill empty space like excel */}
                                            {Array.from({ length: Math.max(0, 10 - worksheetDebits.length) }).map((_, i) => (
                                                <tr key={`empty-r-${i}`} className="h-10">
                                                    <td className="px-6 py-3">&nbsp;</td>
                                                    <td className="px-6 py-3">&nbsp;</td>
                                                    <td className="px-6 py-3">&nbsp;</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>

                        {/* Footer (Summaries) */}
                        <div className="border-t-4 border-slate-200 bg-slate-50">
                            <div className="grid grid-cols-1 lg:grid-cols-2 divide-x-2 divide-slate-200">
                                <div className="px-6 py-5 flex items-center justify-between bg-emerald-50/30">
                                    <span className="text-[10px] font-black text-emerald-800 uppercase tracking-widest">Total Receipt Volume</span>
                                    <span className="text-xl font-black text-emerald-700 font-mono">
                                        ${worksheetCredits.reduce((sum, v) => sum + v.amount, 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                    </span>
                                </div>
                                <div className="px-6 py-5 flex items-center justify-between bg-rose-50/30">
                                    <span className="text-[10px] font-black text-rose-800 uppercase tracking-widest">Total Payment Volume</span>
                                    <span className="text-xl font-black text-rose-700 font-mono">
                                        ${worksheetDebits.reduce((sum, v) => sum + v.amount, 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                    </span>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-2 divide-x-2 divide-slate-200 border-t-2 border-slate-200">
                                {(() => {
                                    const inc = worksheetCredits.reduce((sum, v) => sum + v.amount, 0);
                                    const exp = worksheetDebits.reduce((sum, v) => sum + v.amount, 0);
                                    const diff = inc - exp;
                                    
                                    return (
                                        <>
                                            <div className="px-6 py-6 flex flex-col items-center justify-center bg-white">
                                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mb-2 text-center">Outcome Assessment</p>
                                                {diff >= 0 ? (
                                                    <div className="flex items-center gap-3 bg-emerald-100 text-emerald-700 px-6 py-2 rounded-full border border-emerald-200">
                                                        <Plus size={14} className="font-black" />
                                                        <span className="text-xs font-black uppercase tracking-widest">Surplus Balance Identified</span>
                                                        <span className="text-lg font-black font-mono ml-4">${diff.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                                                    </div>
                                                ) : (
                                                    <div className="flex items-center gap-3 bg-rose-100 text-rose-700 px-6 py-2 rounded-full border border-rose-200">
                                                        <X size={14} className="font-black" />
                                                        <span className="text-xs font-black uppercase tracking-widest">Operational Loss Detected</span>
                                                        <span className="text-lg font-black font-mono ml-4">${Math.abs(diff).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                                                    </div>
                                                )}
                                            </div>
                                            <div className="px-6 py-6 flex flex-col items-center justify-center bg-slate-900 text-white">
                                                <p className="text-[10px] font-bold text-sky-400 uppercase tracking-[0.3em] mb-2">Grand Total Balanced Value</p>
                                                <div className="text-4xl font-black tracking-tighter text-white font-mono">
                                                    ${Math.max(inc, exp).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                                </div>
                                            </div>
                                        </>
                                    );
                                })()}
                            </div>
                        </div>

                        </div>
                    )}
                </div>
            )}

            {activeSection === 'received-payment' && (
                <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                    <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-6 pb-6 border-b-2 border-slate-100">
                        <div className="flex items-center gap-4">
                            <div className="bg-slate-100 p-1 rounded-2xl border border-slate-200 flex items-center gap-2 w-fit">
                                <button 
                                    onClick={() => setRpViewMode('daily')}
                                    className={`px-8 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${rpViewMode === 'daily' ? 'bg-white shadow-lg shadow-emerald-100 text-emerald-600 scale-[1.02] border border-emerald-100' : 'text-slate-400 hover:text-slate-600'}`}
                                >
                                    <History size={14} className="inline mr-2" />
                                    Daily Received Payment Report
                                </button>
                                <button 
                                    onClick={() => setRpViewMode('monthly')}
                                    className={`px-8 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${rpViewMode === 'monthly' ? 'bg-white shadow-lg shadow-emerald-100 text-emerald-600 scale-[1.02] border border-emerald-100' : 'text-slate-400 hover:text-slate-600'}`}
                                >
                                    <BookText size={14} className="inline mr-2" />
                                    Monthly Received Payment Report
                                </button>
                            </div>
                        </div>

                        <div className="flex gap-4">
                            <button 
                                onClick={handlePrint}
                                className="p-3 bg-slate-900 text-white rounded-2xl hover:bg-slate-800 transition-all shadow-xl"
                                title="Export Report"
                            >
                                <Printer size={20} />
                            </button>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                        <div className="bg-white p-6 rounded-2xl border-2 border-slate-100 shadow-sm">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3">Total Receipts (CR)</p>
                            <h2 className="text-3xl font-black text-emerald-600 tracking-tighter">
                                ${vouchers.filter(v => v.type === 'credit' && (rpViewMode === 'daily' ? v.date === selectedDate : v.date.startsWith(selectedMonth))).reduce((sum, v) => sum + v.amount, 0).toLocaleString()}
                            </h2>
                        </div>
                        <div className="bg-white p-6 rounded-2xl border-2 border-slate-100 shadow-sm">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3">Total Payments (DR)</p>
                            <h2 className="text-3xl font-black text-rose-600 tracking-tighter">
                                ${vouchers.filter(v => v.type === 'debit' && (rpViewMode === 'daily' ? v.date === selectedDate : v.date.startsWith(selectedMonth))).reduce((sum, v) => sum + v.amount, 0).toLocaleString()}
                            </h2>
                        </div>
                        <div className="bg-white p-6 rounded-2xl border-2 border-slate-100 shadow-sm">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3">Voucher Count</p>
                            <h2 className="text-3xl font-black text-slate-900 tracking-tighter">
                                {vouchers.filter(v => (rpViewMode === 'daily' ? v.date === selectedDate : v.date.startsWith(selectedMonth))).length}
                            </h2>
                        </div>
                        <div className="bg-slate-900 p-6 rounded-2xl shadow-2xl border-2 border-slate-800">
                            <p className="text-[10px] font-bold text-sky-400 uppercase tracking-[0.2em] mb-3">Net Liquid Balance</p>
                            <h2 className="text-3xl font-black text-white tracking-tighter">
                                ${(() => {
                                    const filtered = vouchers.filter(v => (rpViewMode === 'daily' ? v.date === selectedDate : v.date.startsWith(selectedMonth)));
                                    const cr = filtered.filter(v => v.type === 'credit').reduce((s, v) => s + v.amount, 0);
                                    const dr = filtered.filter(v => v.type === 'debit').reduce((s, v) => s + v.amount, 0);
                                    return (cr - dr).toLocaleString();
                                })()}
                            </h2>
                        </div>
                    </div>

                    <div className="bg-white rounded-[2rem] border-2 border-slate-200 shadow-xl overflow-hidden">
                        <div className="p-8 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                            <div className="flex items-center gap-4">
                                <div className="bg-emerald-100 text-emerald-600 p-3 rounded-2xl">
                                    <BookText size={24} />
                                </div>
                                <div>
                                    <h3 className="text-lg font-black text-slate-900 uppercase tracking-tight">
                                        Collection Detail Ledger ({rpViewMode})
                                    </h3>
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">
                                        Reporting for: {rpViewMode === 'daily' ? selectedDate : selectedMonth}
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Target Period:</span>
                                <input 
                                    type={rpViewMode === 'daily' ? 'date' : 'month'}
                                    value={rpViewMode === 'daily' ? selectedDate : selectedMonth}
                                    onChange={(e) => rpViewMode === 'daily' ? setSelectedDate(e.target.value) : setSelectedMonth(e.target.value)}
                                    className="text-xs font-black bg-white border-2 border-slate-100 px-4 py-2 rounded-xl focus:border-emerald-500 outline-none"
                                />
                            </div>
                        </div>
                        <div className="grid grid-cols-1 lg:grid-cols-2 divide-x divide-slate-200">
                            {/* Left Side: Credit / Receipts */}
                            <div className="flex flex-col">
                                <div className="px-8 py-3 bg-emerald-50 border-b border-slate-100 flex items-center justify-between">
                                    <span className="text-[10px] font-black text-emerald-700 uppercase tracking-widest">Receipts (Credit)</span>
                                    <span className="bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded text-[9px] font-black">CR</span>
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left">
                                        <thead className="bg-slate-50/50 border-b border-slate-100 text-[9px] font-black text-slate-400 uppercase tracking-widest">
                                            <tr>
                                                <th className="px-8 py-4">Account</th>
                                                <th className="px-8 py-4 text-right">Amount</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                            {vouchers
                                                .filter(v => v.type === 'credit' && (rpViewMode === 'daily' ? v.date === selectedDate : v.date.startsWith(selectedMonth)))
                                                .map(v => {
                                                    const acc = accounts.find(a => String(a.id) === String(v.accountId));
                                                    return (
                                                        <tr key={v.id} className="hover:bg-emerald-50/30 transition-colors group">
                                                            <td className="px-8 py-5">
                                                                <p className="text-xs font-black text-slate-900 uppercase tracking-tight">{acc?.name || 'Voucher Entry'}</p>
                                                                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{v.ref}</p>
                                                            </td>
                                                            <td className="px-8 py-5 text-right font-mono text-xs font-black text-emerald-600">
                                                                ${v.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            {vouchers.filter(v => v.type === 'credit' && (rpViewMode === 'daily' ? v.date === selectedDate : v.date.startsWith(selectedMonth))).length === 0 && (
                                                <tr>
                                                    <td colSpan={2} className="px-8 py-10 text-center text-slate-300 text-[10px] font-black uppercase tracking-[0.2em] italic">No Receipts</td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            {/* Right Side: Debit / Payments */}
                            <div className="flex flex-col">
                                <div className="px-8 py-3 bg-rose-50 border-b border-slate-100 flex items-center justify-between">
                                    <span className="text-[10px] font-black text-rose-700 uppercase tracking-widest">Payments (Debit)</span>
                                    <span className="bg-rose-100 text-rose-700 px-2 py-0.5 rounded text-[9px] font-black">DR</span>
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left">
                                        <thead className="bg-slate-50/50 border-b border-slate-100 text-[9px] font-black text-slate-400 uppercase tracking-widest">
                                            <tr>
                                                <th className="px-8 py-4">Account</th>
                                                <th className="px-8 py-4 text-right">Amount</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                            {vouchers
                                                .filter(v => v.type === 'debit' && (rpViewMode === 'daily' ? v.date === selectedDate : v.date.startsWith(selectedMonth)))
                                                .map(v => {
                                                    const acc = accounts.find(a => String(a.id) === String(v.accountId));
                                                    return (
                                                        <tr key={v.id} className="hover:bg-rose-50/30 transition-colors group">
                                                            <td className="px-8 py-5">
                                                                <p className="text-xs font-black text-slate-900 uppercase tracking-tight">{acc?.name || 'Voucher Entry'}</p>
                                                                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{v.ref}</p>
                                                            </td>
                                                            <td className="px-8 py-5 text-right font-mono text-xs font-black text-rose-600">
                                                                -${v.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            {vouchers.filter(v => v.type === 'debit' && (rpViewMode === 'daily' ? v.date === selectedDate : v.date.startsWith(selectedMonth))).length === 0 && (
                                                <tr>
                                                    <td colSpan={2} className="px-8 py-10 text-center text-slate-300 text-[10px] font-black uppercase tracking-[0.2em] italic">No Payments</td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>

                        {/* Summary Footer for Split Ledger */}
                        <div className="bg-slate-900 text-white grid grid-cols-2 divide-x divide-slate-800 border-t border-slate-800">
                            <div className="px-8 py-4 flex items-center justify-between">
                                <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Total Credit</span>
                                <span className="text-sm font-black text-emerald-400">
                                    ${vouchers.filter(v => v.type === 'credit' && (rpViewMode === 'daily' ? v.date === selectedDate : v.date.startsWith(selectedMonth))).reduce((sum, v) => sum + v.amount, 0).toLocaleString()}
                                </span>
                            </div>
                            <div className="px-8 py-4 flex items-center justify-between">
                                <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Total Debit</span>
                                <span className="text-sm font-black text-rose-400">
                                    ${vouchers.filter(v => v.type === 'debit' && (rpViewMode === 'daily' ? v.date === selectedDate : v.date.startsWith(selectedMonth))).reduce((sum, v) => sum + v.amount, 0).toLocaleString()}
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-col lg:flex-row items-stretch lg:items-end justify-between gap-6 pt-4 border-t-2 border-slate-100">
                        <div className="space-y-4">
                            <h3 className="text-2xl font-black text-slate-900 tracking-tight uppercase">Voucher Issuance Terminal</h3>
                            <div className="flex gap-4 p-1 bg-slate-100 rounded-2xl border border-slate-200/50 w-fit">
                                <button 
                                    onClick={() => { setVoucherType('credit'); setShowModal(true); }}
                                    className="flex items-center gap-3 bg-white text-emerald-700 px-6 py-3 rounded-xl font-black hover:bg-emerald-50 transition-all shadow-lg active:scale-95 text-sm border-b-4 border-emerald-200"
                                >
                                    <div className="w-6 h-6 bg-emerald-100 text-emerald-600 rounded-lg flex items-center justify-center font-black text-[10px]">CR</div>
                                    CREDIT VOUCHER
                                </button>
                                <button 
                                    onClick={() => { setVoucherType('debit'); setShowModal(true); }}
                                    className="flex items-center gap-3 bg-white text-rose-700 px-6 py-3 rounded-xl font-black hover:bg-rose-50 transition-all shadow-lg active:scale-95 text-sm border-b-4 border-rose-200"
                                >
                                    <div className="w-6 h-6 bg-rose-100 text-rose-600 rounded-lg flex items-center justify-center font-black text-[10px]">DR</div>
                                    DEBIT VOUCHER
                                </button>
                            </div>
                        </div>

                        <div className="flex gap-4">
                            <div className="bg-white p-4 rounded-2xl border-2 border-slate-100 shadow-sm flex items-center gap-4">
                                <div className="space-y-1">
                                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Selected Posting Date</p>
                                    <div className="flex items-center gap-2">
                                        <input 
                                            type="date" 
                                            value={selectedDate}
                                            onChange={(e) => setSelectedDate(e.target.value)}
                                            className="text-xs font-black text-slate-900 uppercase tracking-widest bg-slate-50 px-3 py-1.5 rounded-lg border-0 outline-none ring-1 ring-slate-200"
                                        />
                                    </div>
                                </div>
                                <button 
                                    onClick={handleEndDayClosing}
                                    className="h-10 px-4 bg-sky-600 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-sky-700 transition-all shadow-md group border-b-4 border-sky-800 active:border-b-0 active:translate-y-1"
                                >
                                    <ArrowRight size={14} className="inline mr-2 group-hover:translate-x-1 transition-transform" />
                                    Post & Next Day
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {activeSection === 'balance-sheet' && (
                <div className="space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-700">
                    <div className="bg-white p-8 rounded-[2rem] border-2 border-slate-200 shadow-xl overflow-hidden">
                        <div className="flex flex-col md:flex-row items-center justify-between gap-6 mb-8">
                            <div className="flex items-center gap-4">
                                <div className="bg-violet-100 text-violet-600 p-4 rounded-2xl">
                                    <Search size={32} />
                                </div>
                                <div>
                                    <h2 className="text-3xl font-black text-slate-900 tracking-tight uppercase">Balance Sheet</h2>
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Snapshot of Financial Position</p>
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                            <div className="space-y-4">
                                <div className="px-6 py-3 bg-slate-900 text-white rounded-xl flex items-center justify-between">
                                    <span className="text-xs font-black uppercase tracking-widest">Assets</span>
                                    <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
                                </div>
                                <div className="bg-slate-50 rounded-2xl border border-slate-100 p-6 space-y-4">
                                    <div className="flex justify-between items-center pb-2 border-b border-slate-200">
                                        <span className="text-sm font-bold text-slate-600">Cash & Equivalents</span>
                                        <span className="font-mono font-black text-slate-900">${netBalance.toLocaleString()}</span>
                                    </div>
                                    <div className="flex justify-between items-center pb-2 border-b border-slate-200">
                                        <span className="text-sm font-bold text-slate-600">Accounts Receivable</span>
                                        <span className="font-mono font-black text-slate-900">$0.00</span>
                                    </div>
                                    <div className="flex justify-between items-center text-emerald-600 pt-2">
                                        <span className="text-sm font-black uppercase">Total Assets</span>
                                        <span className="font-mono font-black text-xl font-black underline decoration-4 decoration-emerald-200">${netBalance.toLocaleString()}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-4">
                                <div className="px-6 py-3 bg-slate-900 text-white rounded-xl flex items-center justify-between">
                                    <span className="text-xs font-black uppercase tracking-widest">Equity & Liabilities</span>
                                    <div className="w-2 h-2 bg-rose-400 rounded-full animate-pulse" />
                                </div>
                                <div className="bg-slate-50 rounded-2xl border border-slate-100 p-6 space-y-4">
                                    <div className="flex justify-between items-center pb-2 border-b border-slate-200">
                                        <span className="text-sm font-bold text-slate-600">Retained Earnings</span>
                                        <span className="font-mono font-black text-slate-900">${netBalance.toLocaleString()}</span>
                                    </div>
                                    <div className="flex justify-between items-center pb-2 border-b border-slate-200">
                                        <span className="text-sm font-bold text-slate-600">Accounts Payable</span>
                                        <span className="font-mono font-black text-slate-900">$0.00</span>
                                    </div>
                                    <div className="flex justify-between items-center text-rose-600 pt-2">
                                        <span className="text-sm font-black uppercase">Total Equity & Liab.</span>
                                        <span className="font-mono font-black text-xl font-black underline decoration-4 decoration-rose-200">${netBalance.toLocaleString()}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {activeSection === 'report' && (
                <div className="space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-700">
                    <div className="bg-white p-8 rounded-[2rem] border-2 border-slate-200 shadow-xl overflow-hidden">
                        <div className="flex items-center gap-4 mb-8">
                            <div className="bg-amber-100 text-amber-600 p-4 rounded-2xl">
                                <History size={32} />
                            </div>
                            <div>
                                <h2 className="text-3xl font-black text-slate-900 tracking-tight uppercase">Reporting Center</h2>
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Generated Summaries & Detailed Logs</p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div className="p-6 bg-slate-50 rounded-3xl border-2 border-slate-100 hover:border-amber-500 transition-all cursor-pointer group">
                                <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-amber-600 shadow-sm mb-4 group-hover:bg-amber-600 group-hover:text-white transition-all">
                                    <History size={20} />
                                </div>
                                <h4 className="font-black text-slate-900 uppercase tracking-tight text-sm">Voucher History</h4>
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Full audit log of all entries</p>
                            </div>
                            <div className="p-6 bg-slate-50 rounded-3xl border-2 border-slate-100 hover:border-sky-500 transition-all cursor-pointer group">
                                <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-sky-600 shadow-sm mb-4 group-hover:bg-sky-600 group-hover:text-white transition-all">
                                    <Search size={20} />
                                </div>
                                <h4 className="font-black text-slate-900 uppercase tracking-tight text-sm">Trial Balance</h4>
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Check debit/credit parity</p>
                            </div>
                            <div className="p-6 bg-slate-50 rounded-3xl border-2 border-slate-100 hover:border-emerald-500 transition-all cursor-pointer group">
                                <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-emerald-600 shadow-sm mb-4 group-hover:bg-emerald-600 group-hover:text-white transition-all">
                                    <BookText size={20} />
                                </div>
                                <h4 className="font-black text-slate-900 uppercase tracking-tight text-sm">General Ledger</h4>
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Individual account breakdowns</p>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    )}

            {/* Print Signature Section */}
            <div className="hidden print:block mt-24">
                <div className="grid grid-cols-3 gap-12 text-center">
                    <div className="border-t-2 border-slate-900 pt-3">
                        <p className="text-[10px] font-bold uppercase tracking-widest">Accountant Signature</p>
                    </div>
                    <div className="border-t-2 border-slate-900 pt-3">
                        <p className="text-[10px] font-bold uppercase tracking-widest">Auditor Verification</p>
                    </div>
                    <div className="border-t-2 border-slate-900 pt-3">
                        <p className="text-[10px] font-bold uppercase tracking-widest">Manager/CEO Approval</p>
                    </div>
                </div>
                <div className="mt-20 text-center text-[8px] font-bold text-slate-400 uppercase tracking-[0.5em]">
                    System Generated Closing Voucher - Non Negotiable - Financial Confidential
                </div>
            </div>

            {showModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-md" onClick={() => setShowModal(false)} />
                    <div className="relative bg-white w-full max-w-xl rounded-2xl shadow-2xl overflow-hidden border border-slate-200">
                        <div className={`p-6 flex items-center justify-between border-b ${
                            voucherType === 'credit' ? 'bg-emerald-50/50 border-emerald-100' : 'bg-rose-50/50 border-rose-100'
                        }`}>
                            <div className="flex items-center gap-3">
                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                                    voucherType === 'credit' ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'
                                }`}>
                                    <BookText size={20} />
                                </div>
                                <div>
                                    <h3 className="text-lg font-bold text-slate-900 capitalize">{editingVoucher ? 'Edit' : 'Post'} {voucherType} Voucher</h3>
                                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Entry Ref: {editingVoucher?.ref || `VOUCH-${Math.floor(Math.random() * 10000)}`}</p>
                                </div>
                            </div>
                            <button onClick={() => { setShowModal(false); setEditingVoucher(null); resetForm(); }} className="text-slate-400 hover:text-slate-600 p-2">
                                <X size={20} />
                            </button>
                        </div>
                        
                        <form className="p-8 space-y-6" onSubmit={handlePostVoucher}>
                            <div className="grid grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">Effective Date</label>
                                    <input 
                                        type="date" 
                                        value={formData.date}
                                        onChange={(e) => setFormData(p => ({ ...p, date: e.target.value }))}
                                        className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl text-xs font-bold outline-none focus:ring-2 focus:ring-sky-500"
                                        required
                                    />
                                </div>
                                <div className="space-y-2 relative">
                                    <div className="flex items-center justify-between px-1">
                                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Nominal Account</label>
                                        <button 
                                            type="button" 
                                            onClick={() => setIsAddingAccount(!isAddingAccount)}
                                            className="text-[9px] font-bold text-sky-600 hover:text-sky-700 flex items-center gap-1 group"
                                        >
                                            {isAddingAccount ? <X size={10} /> : <Plus size={10} />}
                                            {isAddingAccount ? 'Cancel' : 'Add New'}
                                        </button>
                                    </div>
                                    
                                    {isAddingAccount ? (
                                        <div className="p-4 bg-sky-50/50 border border-sky-100 rounded-xl space-y-3 animate-in fade-in zoom-in-95 duration-200">
                                            <div className="grid grid-cols-2 gap-3">
                                                <input 
                                                    type="text" 
                                                    placeholder="GL Code" 
                                                    className="px-3 py-2 bg-white border border-sky-100 rounded-lg text-xs font-bold outline-none focus:ring-1 focus:ring-sky-500"
                                                    value={newAccountData.code}
                                                    onChange={(e) => setNewAccountData(p => ({ ...p, code: e.target.value }))}
                                                    required
                                                />
                                                <select 
                                                    className="px-3 py-2 bg-white border border-sky-100 rounded-lg text-[10px] font-bold outline-none focus:ring-1 focus:ring-sky-500"
                                                    value={newAccountData.type}
                                                    onChange={(e) => setNewAccountData(p => ({ ...p, type: e.target.value as Account['type'] }))}
                                                >
                                                    <option value="asset">Asset</option>
                                                    <option value="liability">Liability</option>
                                                    <option value="equity">Equity</option>
                                                    <option value="income">Income</option>
                                                    <option value="expense">Expense</option>
                                                </select>
                                            </div>
                                            <input 
                                                type="text" 
                                                placeholder="Account Description" 
                                                className="w-full px-3 py-2 bg-white border border-sky-100 rounded-lg text-xs font-bold outline-none focus:ring-1 focus:ring-sky-500 uppercase"
                                                value={newAccountData.name}
                                                onChange={(e) => setNewAccountData(p => ({ ...p, name: e.target.value }))}
                                                required
                                            />
                                            <button 
                                                type="button"
                                                onClick={handleCreateAccount}
                                                className="w-full py-2 bg-sky-600 text-white text-[10px] font-bold rounded-lg hover:bg-sky-700 transition-all uppercase tracking-widest"
                                            >
                                                Save Nominal Account
                                            </button>
                                        </div>
                                    ) : (
                                        <select 
                                            className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl text-xs font-bold outline-none focus:ring-2 focus:ring-sky-500 appearance-none"
                                            value={formData.accountId}
                                            onChange={(e) => setFormData(p => ({ ...p, accountId: e.target.value }))}
                                            required
                                        >
                                            <option value="">Select Account...</option>
                                            {accounts.map(acc => (
                                                <option key={acc.id} value={acc.id}>{acc.code} - {acc.name}</option>
                                            ))}
                                        </select>
                                    )}
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">Transaction Value ($)</label>
                                <div className="relative">
                                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">$</span>
                                    <input 
                                        type="number" 
                                        placeholder="0.00"
                                        step="0.01"
                                        value={formData.amount}
                                        onChange={(e) => setFormData(p => ({ ...p, amount: e.target.value }))}
                                        className="w-full pl-8 pr-4 py-4 bg-slate-50 border border-slate-100 rounded-xl text-2xl font-bold outline-none focus:ring-2 focus:ring-sky-500 placeholder:text-slate-200"
                                        required
                                    />
                                </div>
                            </div>

                            <div className="pt-4 flex gap-4">
                                <button 
                                    type="button"
                                    onClick={() => { setShowModal(false); setEditingVoucher(null); resetForm(); }}
                                    className="flex-1 px-6 py-3.5 border border-slate-200 text-slate-500 font-bold rounded-xl text-xs uppercase tracking-widest hover:bg-slate-50 transition-all"
                                >
                                    Cancel
                                </button>
                                <button 
                                    type="submit"
                                    className={`flex-1 px-6 py-3.5 text-white font-bold rounded-xl text-xs uppercase tracking-widest shadow-lg transition-all active:scale-95 ${
                                        voucherType === 'credit' ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-100' : 'bg-rose-600 hover:bg-rose-700 shadow-rose-100'
                                    }`}
                                >
                                    {editingVoucher ? 'Update' : 'Post'} entry
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
