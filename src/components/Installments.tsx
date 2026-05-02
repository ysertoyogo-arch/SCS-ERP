import React, { useState, useEffect } from 'react';
import { Calendar, Search, CreditCard, History, User, Phone, CheckCircle, AlertCircle, Clock, Filter, Receipt, Users, ChevronDown, ChevronUp, LayoutGrid } from 'lucide-react';
import { LoanInstallment } from '../types';
import { motion, AnimatePresence } from 'motion/react';

interface InstallmentsProps {
    onRefresh?: () => void;
}

export default function Installments({ onRefresh }: InstallmentsProps) {
    const [installments, setInstallments] = useState<LoanInstallment[]>([]);
    const [loading, setLoading] = useState(false);
    const [filterDate, setFilterDate] = useState(new Date().toISOString().split('T')[0]);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedSomiti, setSelectedSomiti] = useState('all');
    const [somitis, setSomitis] = useState<{somiti_name: string, member_count: number}[]>([]);
    const [totalMembers, setTotalMembers] = useState(0);
    const [somitiSummary, setSomitiSummary] = useState<any[]>([]);
    const [loadingSummary, setLoadingSummary] = useState(false);
    const [isSomitiMenuOpen, setIsSomitiMenuOpen] = useState(false);
    
    // Batch Collection States
    const [batchIndex, setBatchIndex] = useState<number | null>(null);
    const [batchKisti, setBatchKisti] = useState<any | null>(null);
    const [isPostingBatch, setIsPostingBatch] = useState(false);
    const [batchSavingsAmount, setBatchSavingsAmount] = useState('');
    const [batchKistiAmount, setBatchKistiAmount] = useState('');

    const [selectedInstallment, setSelectedInstallment] = useState<LoanInstallment | null>(null);
    const [selectedMemberForSavings, setSelectedMemberForSavings] = useState<any | null>(null);
    const [savingsAmount, setSavingsAmount] = useState('');
    const [paymentData, setPaymentData] = useState({ amount_paid: '', penalty_amount: '0' });

    useEffect(() => {
        fetchDueInstallments();
        fetchSomitis();
    }, [filterDate]);

    useEffect(() => {
        fetchSomitiSummary();
    }, [selectedSomiti]);

    const fetchSomitiSummary = async () => {
        setLoadingSummary(true);
        try {
            const res = await fetch(`/api/somitis/${encodeURIComponent(selectedSomiti)}/members`, { cache: 'no-store' });
            const data = await res.json();
            setSomitiSummary(data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoadingSummary(false);
        }
    };

    const startBatchCollection = async () => {
        if (somitiSummary.length === 0) return;
        setBatchIndex(0);
        await prepareBatchMember(0);
    };

    const prepareBatchMember = async (index: number) => {
        const member = somitiSummary[index];
        if (!member) {
            setBatchIndex(null);
            return;
        }

        setBatchSavingsAmount('');
        setBatchKistiAmount('');
        setBatchKisti(null);

        // Fetch kisti for this member
        try {
            const res = await fetch(`/api/members/${member.id}/next-installment`, { cache: 'no-store' });
            if (res.ok) {
                const data = await res.json();
                setBatchKisti(data);
                setBatchKistiAmount(data.balance_due?.toString() || '0');
            }
        } catch (err) {
            console.error("No active loan for member", err);
        }
    };

    const handleBatchPost = async () => {
        if (batchIndex === null) return;
        const member = somitiSummary[batchIndex];
        setIsPostingBatch(true);

        try {
            const savingsAmt = Number(batchSavingsAmount) || 0;
            const kistiAmt = Number(batchKistiAmount) || 0;

            // 1. Post Savings if amount > 0
            if (savingsAmt > 0) {
                await fetch('/api/savings/deposit', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        member_id: member.id,
                        amount: savingsAmt,
                        note: `Batch Collection: ${selectedSomiti}`
                    })
                });
            }

            // 2. Post Kisti (Installment) if kisti exists and amount > 0
            if (batchKisti && kistiAmt > 0) {
                await fetch('/api/installments/pay', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        installment_id: batchKisti.id,
                        amount_paid: kistiAmt,
                        penalty_amount: 0, // Simplified for batch
                        payment_method: 'cash',
                        note: `Batch Collection: ${selectedSomiti}`
                    })
                });
            }

            // Update local state for immediate feedback
            const updatedSummary = [...somitiSummary];
            if (updatedSummary[batchIndex]) {
                updatedSummary[batchIndex] = {
                    ...updatedSummary[batchIndex],
                    savings_balance: (Number(updatedSummary[batchIndex].savings_balance) || 0) + savingsAmt,
                    outstanding_loan: (Number(updatedSummary[batchIndex].outstanding_loan) || 0) - kistiAmt
                };
                setSomitiSummary(updatedSummary);
            }

            // Move to next or finish
            if (batchIndex + 1 < somitiSummary.length) {
                const nextIndex = batchIndex + 1;
                setBatchIndex(nextIndex);
                await prepareBatchMember(nextIndex);
            } else {
                setBatchIndex(null);
                fetchDueInstallments();
                if (onRefresh) onRefresh();
                alert("Somiti Collection Completed!");
            }
        } catch (err) {
            console.error(err);
            alert("Posting failed. Please check your connection.");
        } finally {
            setIsPostingBatch(false);
        }
    };

    const handleSavingsDeposit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedMemberForSavings) return;

        try {
            const res = await fetch('/api/savings/deposit', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    member_id: selectedMemberForSavings.id,
                    amount: Number(savingsAmount),
                    note: `Somiti: ${selectedSomiti}`
                })
            });

            if (res.ok) {
                fetchSomitiSummary();
                if (onRefresh) onRefresh();
                setSelectedMemberForSavings(null);
                setSavingsAmount('');
            }
        } catch (err) {
            console.error(err);
        }
    };

    const handleQuickCollectKisti = async (memberId: number) => {
        try {
            const res = await fetch(`/api/members/${memberId}/next-installment`, { cache: 'no-store' });
            if (res.ok) {
                const data = await res.json();
                const penalty = calculatePenalty(data.due_date);
                setSelectedInstallment(data);
                setPaymentData({ 
                    amount_paid: (data.balance_due || 0).toString(), 
                    penalty_amount: penalty.toString() 
                });
            } else {
                alert("No active loans or pending installments found for this member.");
            }
        } catch (err) {
            console.error(err);
        }
    };

    const fetchSomitis = async () => {
        try {
            const [somitisRes, totalRes] = await Promise.all([
                fetch('/api/somitis'),
                fetch('/api/somitis/total-members')
            ]);
            const somitisData = await somitisRes.json();
            const totalData = await totalRes.json();
            
            setSomitis(somitisData);
            setTotalMembers(totalData.count);
        } catch (err) {
            console.error(err);
        }
    };

    const fetchDueInstallments = async () => {
        setLoading(true);
        try {
            const res = await fetch(`/api/installments/due?date=${filterDate}`, { cache: 'no-store' });
            const data = await res.json();
            setInstallments(data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleCollectPayment = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedInstallment) return;

        try {
            const res = await fetch('/api/installments/collect', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    installment_id: selectedInstallment.id,
                    amount_paid: Number(paymentData.amount_paid),
                    penalty_amount: Number(paymentData.penalty_amount)
                })
            });

            if (res.ok) {
                fetchDueInstallments();
                if (onRefresh) onRefresh();
                setSelectedInstallment(null);
                setPaymentData({ amount_paid: '', penalty_amount: '0' });
            }
        } catch (err) {
            console.error(err);
        }
    };

    const filteredList = installments.filter(i => {
        const matchesSearch = i.member_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            i.loan_no?.toLowerCase().includes(searchTerm.toLowerCase());
        const iSomiti = i.somiti_name || 'General';
        const matchesSomiti = selectedSomiti === 'all' || iSomiti === selectedSomiti;
        return matchesSearch && matchesSomiti;
    });

    const calculatePenalty = (due: string) => {
        const dueDate = new Date(due);
        const today = new Date();
        if (today > dueDate) {
            const diffDays = Math.ceil((today.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));
            return Math.max(0, diffDays * 5); // Example: 5 currency units per day
        }
        return 0;
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Kisti Collection</h1>
                    <p className="text-slate-500 text-sm">Daily installment collection sheet and history</p>
                </div>
                <div className="flex items-center gap-3">
                    <div className="relative">
                        <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                        <input 
                            type="date" 
                            className="pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-sky-500/20"
                            value={filterDate}
                            onChange={(e) => setFilterDate(e.target.value)}
                        />
                    </div>
                </div>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Total Due Today</p>
                    <p className="text-2xl font-bold text-slate-900">
                        ${installments.reduce((acc, i) => acc + (i.balance_due || 0), 0).toLocaleString()}
                    </p>
                </div>
                <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Pending Collections</p>
                    <p className="text-2xl font-bold text-sky-600">{installments.length} Kistis</p>
                </div>
                <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Portfolio At Risk</p>
                    <p className="text-2xl font-bold text-rose-600">
                        ${installments.filter(i => new Date(i.due_date) < new Date()).reduce((acc, i) => acc + (i.balance_due || 0), 0).toLocaleString()}
                    </p>
                </div>
            </div>

            {/* Somiti Selection Hub */}
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden group">
                <button 
                    onClick={() => setIsSomitiMenuOpen(!isSomitiMenuOpen)}
                    className="w-full px-6 py-4 flex items-center justify-between hover:bg-slate-50 transition-colors"
                >
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-sky-50 text-sky-600 rounded-2xl group-hover:scale-110 transition-transform">
                            <Users size={20} />
                        </div>
                        <div className="text-left">
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Somiti / Group Selector</p>
                            <p className="text-sm font-bold text-slate-900">
                                {selectedSomiti === 'all' ? 'All Active Somitis' : `${selectedSomiti} Somiti`}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.1em] bg-slate-100 px-2 py-1 rounded-lg">
                            {somitis.length} Groups Detected
                        </span>
                        {isSomitiMenuOpen ? <ChevronUp size={20} className="text-slate-400" /> : <ChevronDown size={20} className="text-slate-400" />}
                    </div>
                </button>

                <AnimatePresence>
                    {isSomitiMenuOpen && (
                        <motion.div 
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="overflow-hidden border-t border-slate-100"
                        >
                            <div className="p-6 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3 bg-slate-50/30">
                                <button 
                                    onClick={() => {
                                        setSelectedSomiti('all');
                                        setIsSomitiMenuOpen(false);
                                    }}
                                    className={`px-4 py-4 rounded-2xl text-xs font-bold transition-all border text-center ${
                                        selectedSomiti === 'all' 
                                        ? 'bg-sky-500 text-white border-sky-500 shadow-lg shadow-sky-100' 
                                        : 'bg-white text-slate-500 border-slate-200 hover:border-sky-200 hover:bg-sky-50/50'
                                    }`}
                                >
                                    <LayoutGrid size={16} className="mx-auto mb-1 opacity-60" />
                                    <p>All Groups</p>
                                    <p className={`text-[9px] mt-1 ${selectedSomiti === 'all' ? 'text-sky-100' : 'text-slate-400'}`}>
                                        {totalMembers} Total Members
                                    </p>
                                </button>
                                {somitis.map(s => {
                                    return (
                                        <button 
                                            key={s.somiti_name}
                                            onClick={() => {
                                                setSelectedSomiti(s.somiti_name);
                                                setIsSomitiMenuOpen(false);
                                            }}
                                            className={`px-4 py-4 rounded-2xl text-xs font-bold transition-all border flex flex-col items-center justify-center gap-1 ${
                                                selectedSomiti === s.somiti_name 
                                                ? 'bg-sky-500 text-white border-sky-500 shadow-lg shadow-sky-100' 
                                                : 'bg-white text-slate-500 border-slate-200 hover:border-sky-200 hover:bg-sky-50/50'
                                            }`}
                                        >
                                            <Users size={16} className="mb-1 opacity-60" />
                                            <span className="truncate w-full">{s.somiti_name}</span>
                                            <span className={`text-[9px] ${selectedSomiti === s.somiti_name ? 'text-sky-100' : 'text-slate-400'}`}>
                                                {s.member_count} Members
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {/* Somiti Member Balance Summary - Now shows for All or Specific Somiti */}
            <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden"
            >
                <div className="p-6 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-sky-50/30">
                    <div>
                        <h2 className="text-lg font-bold text-slate-900">
                            {selectedSomiti === 'all' ? 'Universal Member Ledger' : `${selectedSomiti} Somiti - Member Ledger`}
                        </h2>
                        <p className="text-xs text-slate-500">
                            {selectedSomiti === 'all' ? 'Full directory access for collection' : `Summary of members in ${selectedSomiti}`}
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-4 items-center">
                        <div className="relative min-w-[200px]">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                            <input 
                                type="text"
                                placeholder="Find member in ledger..."
                                className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-sky-500/20"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                        <div className="text-right border-x border-slate-200 px-4 hidden md:block">
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Aggregate Stats</p>
                            <div className="flex items-center gap-2">
                                <p className="text-sm font-bold text-emerald-600">
                                    ${somitiSummary.reduce((acc, m) => acc + (m.savings_balance || 0), 0).toLocaleString()}
                                </p>
                                <span className="text-slate-300">/</span>
                                <p className="text-sm font-bold text-rose-600">
                                    ${somitiSummary.reduce((acc, m) => acc + (m.outstanding_loan || 0), 0).toLocaleString()}
                                </p>
                            </div>
                        </div>
                        <button 
                            onClick={startBatchCollection}
                            disabled={somitiSummary.length === 0 || selectedSomiti === 'all'}
                            title={selectedSomiti === 'all' ? "Select a specific Somiti to use Batch Collection" : "Start sequential collection for this group"}
                            className="flex items-center gap-2 px-5 py-2.5 bg-emerald-500 text-white rounded-2xl text-xs font-bold hover:bg-emerald-600 transition-all shadow-lg shadow-emerald-200 disabled:opacity-50"
                        >
                            <CheckCircle size={16} />
                            Batch Process
                        </button>
                    </div>
                </div>
                <div className="overflow-x-auto max-h-[400px] overflow-y-auto">
                    <table className="w-full text-left">
                        <thead className="bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase tracking-wider sticky top-0 z-10 backdrop-blur-sm">
                            <tr>
                                <th className="px-6 py-4">Member Info</th>
                                <th className="px-6 py-4">Membership #</th>
                                <th className="px-6 py-4">Loan Principal</th>
                                <th className="px-6 py-4">Disbursed At</th>
                                {selectedSomiti === 'all' && <th className="px-6 py-4">Group</th>}
                                <th className="px-6 py-4 text-emerald-600">Savings Bal.</th>
                                <th className="px-6 py-4 text-amber-600">Loan Bal.</th>
                                <th className="px-6 py-4 text-right">Activity Posting</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loadingSummary ? (
                                <tr>
                                    <td colSpan={selectedSomiti === 'all' ? 8 : 7} className="px-6 py-8 text-center text-slate-400 text-xs italic">
                                        Loading member ledger...
                                    </td>
                                </tr>
                            ) : somitiSummary.filter(m => 
                                m.name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
                                m.membership_no?.toLowerCase().includes(searchTerm.toLowerCase())
                            ).length === 0 ? (
                                <tr>
                                    <td colSpan={selectedSomiti === 'all' ? 8 : 7} className="px-6 py-8 text-center text-slate-400 text-xs italic">
                                        No members found matching your search
                                    </td>
                                </tr>
                            ) : (
                                somitiSummary
                                    .filter(m => 
                                        m.name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
                                        m.membership_no?.toLowerCase().includes(searchTerm.toLowerCase())
                                    )
                                    .slice(0, selectedSomiti === 'all' ? 50 : undefined) // Limit "All" view to 50 for performance
                                    .map(member => (
                                    <tr key={member.id} className="hover:bg-slate-50/50 transition-colors">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 font-bold text-xs">
                                                    {member.name?.charAt(0)}
                                                </div>
                                                <div>
                                                    <p className="font-bold text-slate-900 text-sm">{member.name}</p>
                                                    <p className="text-[9px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full uppercase inline-block">Active</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-xs font-medium text-slate-500">
                                            {member.membership_no}
                                        </td>
                                        <td className="px-6 py-4">
                                            <p className="text-xs font-bold text-slate-700">
                                                {member.active_loan_principal ? `$${Number(member.active_loan_principal).toLocaleString()}` : '-'}
                                            </p>
                                        </td>
                                        <td className="px-6 py-4">
                                            <p className="text-[10px] font-medium text-slate-500 uppercase tracking-tight">
                                                {member.active_loan_disbursed_at ? new Date(member.active_loan_disbursed_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '-'}
                                            </p>
                                        </td>
                                        {selectedSomiti === 'all' && (
                                            <td className="px-6 py-4 text-xs font-bold text-sky-600">
                                                {member.somiti_name || 'General'}
                                            </td>
                                        )}
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-1.5">
                                                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                                <p className="text-sm font-bold text-slate-900">${(member.savings_balance || 0).toLocaleString()}</p>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-1.5">
                                                <div className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                                                <p className="text-sm font-bold text-slate-900">${(member.outstanding_loan || 0).toLocaleString()}</p>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                <button 
                                                    onClick={() => {
                                                        setSelectedMemberForSavings(member);
                                                        setSavingsAmount('');
                                                    }}
                                                    className="px-2 py-1 bg-emerald-50 text-emerald-600 rounded-lg text-[10px] font-bold hover:bg-emerald-100 transition-colors"
                                                >
                                                    Savings
                                                </button>
                                                <button 
                                                    onClick={() => handleQuickCollectKisti(member.id)}
                                                    className="px-2 py-1 bg-sky-50 text-sky-600 rounded-lg text-[10px] font-bold hover:bg-sky-100 transition-colors"
                                                >
                                                    Collect
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
                {selectedSomiti === 'all' && somitiSummary.length > 50 && (
                    <div className="p-3 text-center bg-slate-50 border-t border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                        Showing first 50 members. Use search to find others.
                    </div>
                )}
            </motion.div>

            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-4 border-b border-slate-100 flex flex-wrap gap-4 items-center bg-slate-50/50">
                    <div className="relative flex-1 min-w-[240px]">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                        <input 
                            type="text" 
                            placeholder="Search borrower or loan ID..." 
                            className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-sky-500/20"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em]">
                            <tr>
                                <th className="px-6 py-4">Beneficiary</th>
                                <th className="px-6 py-4">Loan Details</th>
                                <th className="px-6 py-4">Due Date</th>
                                <th className="px-6 py-4">Amount Due</th>
                                <th className="px-6 py-4">Late Penalty</th>
                                <th className="px-6 py-4">Status</th>
                                <th className="px-6 py-4 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr>
                                    <td colSpan={7} className="px-6 py-12 text-center text-slate-400">
                                        <div className="flex flex-col items-center gap-2">
                                            <div className="w-6 h-6 border-2 border-sky-500 border-t-transparent rounded-full animate-spin" />
                                            <span className="text-xs font-medium">Generating collection sheet...</span>
                                        </div>
                                    </td>
                                </tr>
                            ) : filteredList.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-6 py-12 text-center text-slate-400">
                                        <div className="flex flex-col items-center gap-2">
                                            <AlertCircle size={24} className="opacity-20" />
                                            <span className="text-xs font-medium">No collections pending for this period</span>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                Array.from(new Set(filteredList.map(i => i.somiti_name || 'General'))).map(somiti => (
                                    <React.Fragment key={somiti}>
                                        <tr className="bg-slate-100/50">
                                            <td colSpan={7} className="px-6 py-2">
                                                <div className="flex items-center gap-2">
                                                    <Users size={14} className="text-sky-600" />
                                                    <span className="text-[10px] font-bold text-slate-900 uppercase tracking-widest">{somiti} Somiti</span>
                                                    <span className="text-[9px] font-bold text-slate-400">({filteredList.filter(i => (i.somiti_name || 'General') === somiti).length} Members)</span>
                                                </div>
                                            </td>
                                        </tr>
                                        {filteredList.filter(i => (i.somiti_name || 'General') === somiti).map(i => {
                                            const penalty = calculatePenalty(i.due_date);
                                            const isOverdue = new Date(i.due_date) < new Date();
                                            
                                            return (
                                                <tr key={i.id} className="hover:bg-slate-50/50 transition-colors">
                                                    <td className="px-6 py-4">
                                                        <div className="flex items-center gap-3">
                                                            <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 font-bold text-xs uppercase">
                                                                {i.member_name?.charAt(0)}
                                                            </div>
                                                            <div>
                                                                <p className="font-bold text-slate-900 text-sm">{i.member_name}</p>
                                                                <div className="flex items-center gap-2">
                                                                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{i.membership_no}</p>
                                                                    <p className="text-[10px] text-slate-400 flex items-center gap-1 border-l border-slate-200 pl-2">
                                                                        <Phone size={10} /> {i.phone}
                                                                    </p>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <p className="text-xs font-bold text-slate-700">{i.loan_no}</p>
                                                        <p className="text-[10px] text-slate-400">Installment #{i.installment_no}</p>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <div className={`text-xs font-medium inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full ${isOverdue ? 'bg-rose-50 text-rose-600' : 'bg-slate-50 text-slate-600'}`}>
                                                            {isOverdue ? <AlertCircle size={10} /> : <Clock size={10} />}
                                                            {new Date(i.due_date).toLocaleDateString()}
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <p className="text-sm font-bold text-slate-900">${(i.balance_due || 0).toLocaleString()}</p>
                                                        <p className="text-[10px] text-slate-400 uppercase tracking-wider">Balance Due</p>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <p className={`text-sm font-bold ${penalty > 0 ? 'text-rose-600' : 'text-slate-400'}`}>
                                                            ${penalty.toLocaleString()}
                                                        </p>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <span className={`text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded ${
                                                            i.status === 'partial' ? 'bg-amber-100 text-amber-600' : 'bg-slate-100 text-slate-500'
                                                        }`}>
                                                            {i.status}
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-4 text-right">
                                                        <button 
                                                            onClick={() => {
                                                                setSelectedInstallment(i);
                                                                setPaymentData({ amount_paid: (i.balance_due || 0).toString(), penalty_amount: penalty.toString() });
                                                            }}
                                                            className="inline-flex items-center gap-2 px-3 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold transition-all shadow-sm active:scale-95"
                                                        >
                                                            <CreditCard size={14} />
                                                            Collect
                                                        </button>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </React.Fragment>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Collection History / Recent Activity */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                 {/* This could be a separate section for history if needed */}
            </div>

            {/* Batch Collection Wizard Modal */}
            <AnimatePresence>
                {batchIndex !== null && (
                    <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md z-[60] flex items-center justify-center p-4">
                        <motion.div 
                            initial={{ opacity: 0, scale: 0.95, y: 30 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 30 }}
                            className="bg-white w-full max-w-xl rounded-[40px] shadow-2xl overflow-hidden border border-slate-100"
                        >
                            <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-sky-500">
                                <div className="text-white">
                                    <div className="flex items-center gap-2 mb-1">
                                        <Users size={16} className="text-sky-200" />
                                        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-sky-200">
                                            Somiti Collection Session
                                        </span>
                                    </div>
                                    <h3 className="text-2xl font-black">{selectedSomiti} Somiti</h3>
                                    <p className="text-[10px] font-bold text-sky-100/80 uppercase tracking-[0.2em] mt-1 flex items-center gap-1.5">
                                        <Calendar size={12} />
                                        Collection Date: {new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })}
                                    </p>
                                    <div className="flex items-center gap-3 mt-4">
                                        <div className="h-1.5 w-32 bg-sky-700/50 rounded-full overflow-hidden">
                                            <div 
                                                className="h-full bg-white transition-all duration-500" 
                                                style={{ width: `${((batchIndex + 1) / somitiSummary.length) * 100}%` }}
                                            />
                                        </div>
                                        <span className="text-xs font-bold text-sky-100">
                                            {batchIndex + 1} of {somitiSummary.length} Members
                                        </span>
                                    </div>
                                </div>
                                <button 
                                    onClick={() => setBatchIndex(null)}
                                    className="p-3 bg-sky-400 hover:bg-sky-300 text-white rounded-2xl transition-colors"
                                >
                                    <X size={20} />
                                </button>
                            </div>

                            <div className="p-8 space-y-8">
                                {/* Member Identity */}
                                <div className="flex items-center gap-6 p-6 bg-slate-50 rounded-[32px]">
                                    <div className="w-16 h-16 rounded-[24px] bg-sky-100 flex items-center justify-center text-sky-600 font-black text-2xl shadow-inner uppercase">
                                        {somitiSummary[batchIndex]?.name?.charAt(0)}
                                    </div>
                                    <div>
                                        <h4 className="text-xl font-black text-slate-900">{somitiSummary[batchIndex]?.name}</h4>
                                        <div className="flex flex-wrap gap-2 mt-2">
                                            <span className="text-[10px] font-black text-slate-400 bg-slate-200 px-2 py-0.5 rounded-lg uppercase tracking-wider">
                                                ID: {somitiSummary[batchIndex]?.membership_no}
                                            </span>
                                            <span className="text-[10px] font-black text-emerald-600 bg-emerald-100/50 px-2 py-0.5 rounded-lg uppercase tracking-wider border border-emerald-200">
                                                Savings: ${somitiSummary[batchIndex]?.savings_balance?.toLocaleString() || '0'}
                                            </span>
                                            <span className="text-[10px] font-black text-rose-600 bg-rose-100/50 px-2 py-0.5 rounded-lg uppercase tracking-wider border border-rose-200">
                                                Loan: ${somitiSummary[batchIndex]?.outstanding_loan?.toLocaleString() || '0'}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {/* Savings Input */}
                                    <div className="space-y-3">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">Savings Deposit</label>
                                        <div className="bg-emerald-50/50 p-6 rounded-[32px] border border-emerald-100 group focus-within:border-emerald-300 transition-colors">
                                            <div className="flex items-center justify-between mb-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="p-2 bg-white rounded-xl shadow-sm text-emerald-600">
                                                        <LayoutGrid size={16} />
                                                    </div>
                                                    <span className="text-xs font-bold text-emerald-800">Regular Savings</span>
                                                </div>
                                                <div className="text-right">
                                                    <p className="text-[8px] font-black text-emerald-400 uppercase tracking-tighter">Current Balance</p>
                                                    <p className="text-xs font-black text-emerald-600">${somitiSummary[batchIndex]?.savings_balance?.toLocaleString() || '0'}</p>
                                                </div>
                                            </div>
                                            <input 
                                                type="number"
                                                className="w-full bg-transparent text-2xl font-black text-emerald-600 outline-none placeholder:text-emerald-200"
                                                placeholder="0.00"
                                                value={batchSavingsAmount}
                                                onChange={(e) => setBatchSavingsAmount(e.target.value)}
                                            />
                                            <p className="text-[10px] font-bold text-emerald-400 mt-2 uppercase">Amount to credit</p>
                                        </div>
                                    </div>

                                    {/* Kisti Input */}
                                    <div className="space-y-3">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">Loan Installment (Kisti)</label>
                                        <div className={`p-6 rounded-[32px] border transition-colors ${batchKisti ? 'bg-sky-50/50 border-sky-100 group focus-within:border-sky-300' : 'bg-slate-50 border-slate-200 opacity-50'}`}>
                                            <div className="flex items-center justify-between mb-4">
                                                <div className="flex items-center gap-3">
                                                    <div className={`p-2 rounded-xl shadow-sm ${batchKisti ? 'bg-white text-sky-600' : 'bg-slate-200 text-slate-400'}`}>
                                                        <Receipt size={16} />
                                                    </div>
                                                    <span className={`text-xs font-bold ${batchKisti ? 'text-sky-800' : 'text-slate-400'}`}>
                                                        {batchKisti ? `Loan: ${batchKisti.loan_no}` : 'No Active Loan'}
                                                    </span>
                                                </div>
                                                {batchKisti && (
                                                    <div className="text-right">
                                                        <p className="text-[8px] font-black text-sky-400 uppercase tracking-tighter">Current Loan Bal.</p>
                                                        <p className="text-xs font-black text-rose-600">${somitiSummary[batchIndex]?.outstanding_loan?.toLocaleString() || '0'}</p>
                                                    </div>
                                                )}
                                            </div>

                                            {batchKisti && (
                                                <div className="grid grid-cols-2 gap-4 mb-4 p-3 bg-white/50 rounded-2xl border border-sky-100/50">
                                                    <div>
                                                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Principal (Net)</p>
                                                        <p className="text-xs font-bold text-slate-700">${Number(batchKisti.principal_amount).toLocaleString()}</p>
                                                    </div>
                                                    <div>
                                                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Total (Interest+)</p>
                                                        <p className="text-xs font-bold text-slate-700">${Number(batchKisti.total_payable).toLocaleString()}</p>
                                                    </div>
                                                    <div className="col-span-2 pt-2 border-t border-sky-100/30 flex justify-between items-center">
                                                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Disbursed Date</p>
                                                        <p className="text-[10px] font-bold text-slate-600">
                                                            {batchKisti.disbursed_at ? new Date(batchKisti.disbursed_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : 'N/A'}
                                                        </p>
                                                    </div>
                                                </div>
                                            )}

                                            <input 
                                                type="number"
                                                disabled={!batchKisti}
                                                className="w-full bg-transparent text-2xl font-black text-sky-600 outline-none placeholder:text-sky-200"
                                                placeholder="0.00"
                                                value={batchKistiAmount}
                                                onChange={(e) => setBatchKistiAmount(e.target.value)}
                                            />
                                            <div className="flex justify-between items-center mt-2">
                                                <p className="text-[10px] font-bold text-sky-400 uppercase">Amount Due</p>
                                                {batchKisti && (
                                                    <span className="text-[10px] font-black text-rose-500 bg-rose-50 px-2 py-0.5 rounded-lg uppercase">
                                                        Due: {batchKisti.due_date?.split('T')[0]}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="pt-4 flex gap-4">
                                    <button 
                                        type="button"
                                        onClick={() => {
                                            if (batchIndex + 1 < somitiSummary.length) {
                                                const nextIndex = batchIndex + 1;
                                                setBatchIndex(nextIndex);
                                                prepareBatchMember(nextIndex);
                                            } else {
                                                setBatchIndex(null);
                                            }
                                        }}
                                        className="flex-1 px-8 py-5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-[24px] text-sm font-black transition-all"
                                    >
                                        Skip Member
                                    </button>
                                    <button 
                                        onClick={handleBatchPost}
                                        disabled={isPostingBatch || (Number(batchSavingsAmount) <= 0 && Number(batchKistiAmount) <= 0)}
                                        className="flex-[2] px-8 py-5 bg-sky-500 hover:bg-sky-600 text-white rounded-[24px] text-sm font-black transition-all shadow-xl shadow-sky-200 disabled:opacity-50 disabled:shadow-none flex items-center justify-center gap-2 group"
                                    >
                                        {isPostingBatch ? (
                                            <Clock className="animate-spin" size={20} />
                                        ) : (
                                            <>
                                                <span>Post & Move to Next</span>
                                                <ChevronDown size={18} className="rotate-270 group-hover:translate-x-1 transition-transform" />
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Savings Modal */}
            <AnimatePresence>
                {selectedMemberForSavings && (
                    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                        <motion.div 
                            initial={{ opacity: 0, scale: 0.9, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.9, y: 20 }}
                            className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden border border-slate-200"
                        >
                            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-emerald-50/30">
                                <div>
                                    <h3 className="text-lg font-bold text-slate-900">Post Savings Deposit</h3>
                                    <p className="text-xs text-slate-500">For {selectedMemberForSavings.name} ({selectedMemberForSavings.membership_no})</p>
                                </div>
                                <button onClick={() => setSelectedMemberForSavings(null)} className="p-2 hover:bg-white rounded-xl transition-colors">
                                    <X size={20} className="text-slate-400" />
                                </button>
                            </div>

                            <div className="mx-6 mt-6 p-4 bg-emerald-50 rounded-2xl border border-emerald-100">
                                <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest mb-1">Current Savings Balance</p>
                                <p className="text-xl font-black text-emerald-700">${(selectedMemberForSavings.savings_balance || 0).toLocaleString()}</p>
                            </div>

                            <form onSubmit={handleSavingsDeposit} className="p-6 space-y-4">
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">Deposit Amount</label>
                                    <div className="relative">
                                        <Receipt className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
                                        <input 
                                            required
                                            type="number"
                                            className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-emerald-500/20 focus:bg-white transition-all text-sm font-bold"
                                            value={savingsAmount}
                                            onChange={(e) => setSavingsAmount(e.target.value)}
                                            placeholder="Enter amount"
                                            autoFocus
                                        />
                                    </div>
                                </div>

                                <div className="pt-4 flex gap-3">
                                    <button 
                                        type="button"
                                        onClick={() => setSelectedMemberForSavings(null)}
                                        className="flex-1 px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-2xl text-sm font-bold transition-all"
                                    >
                                        Cancel
                                    </button>
                                    <button 
                                        type="submit"
                                        className="flex-[2] px-4 py-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-2xl text-sm font-bold transition-all shadow-lg shadow-emerald-200 active:scale-95"
                                    >
                                        Confirm Deposit
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Payment Modal */}
            <AnimatePresence>
                {selectedInstallment && (
                    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                        <motion.div 
                            initial={{ opacity: 0, scale: 0.9, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.9, y: 20 }}
                            className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden border border-slate-200"
                        >
                            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                                <div>
                                    <h3 className="text-lg font-bold text-slate-900">Record Collection</h3>
                                    <p className="text-xs text-slate-500">For {selectedInstallment.member_name} ({selectedInstallment.membership_no})</p>
                                </div>
                                <button onClick={() => setSelectedInstallment(null)} className="p-2 hover:bg-white rounded-xl transition-colors">
                                    <X size={20} className="text-slate-400" />
                                </button>
                            </div>

                            <div className="mx-6 mt-6 p-4 bg-sky-50 rounded-2xl border border-sky-100 flex justify-between items-center">
                                <div>
                                    <p className="text-[10px] font-bold text-sky-600 uppercase tracking-widest mb-1">Loan Number</p>
                                    <p className="text-sm font-bold text-slate-900">{selectedInstallment.loan_no}</p>
                                </div>
                                <div className="text-right">
                                    <p className="text-[10px] font-bold text-rose-600 uppercase tracking-widest mb-1">Total Outstanding</p>
                                    <p className="text-sm font-black text-rose-700">
                                        ${somitiSummary.find(m => m.id === selectedInstallment.member_id)?.outstanding_loan?.toLocaleString() || 'N/A'}
                                    </p>
                                </div>
                            </div>

                            <form onSubmit={handleCollectPayment} className="p-6 space-y-4">
                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">Payment Amount</label>
                                    <div className="relative">
                                        <Receipt className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
                                        <input 
                                            required
                                            type="number"
                                            step="0.01"
                                            className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-emerald-500/20 focus:bg-white transition-all text-sm font-bold"
                                            value={paymentData.amount_paid}
                                            onChange={(e) => setPaymentData({...paymentData, amount_paid: e.target.value})}
                                            placeholder="0.00"
                                        />
                                    </div>
                                    <p className="text-[10px] text-slate-500 px-1">Maximum due: ${selectedInstallment.balance_due?.toLocaleString()}</p>
                                </div>

                                <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">Late Penalty</label>
                                    <div className="relative">
                                        <AlertCircle className="absolute left-4 top-1/2 -translate-y-1/2 text-rose-300" size={18} />
                                        <input 
                                            type="number"
                                            step="0.01"
                                            className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-rose-500/20 focus:bg-white transition-all text-sm font-bold text-rose-600"
                                            value={paymentData.penalty_amount}
                                            onChange={(e) => setPaymentData({...paymentData, penalty_amount: e.target.value})}
                                        />
                                    </div>
                                </div>

                                <div className="pt-4 flex gap-3">
                                    <button 
                                        type="button"
                                        onClick={() => setSelectedInstallment(null)}
                                        className="flex-1 px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-2xl text-sm font-bold transition-all"
                                    >
                                        Cancel
                                    </button>
                                    <button 
                                        type="submit"
                                        className="flex-[2] px-4 py-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-2xl text-sm font-bold transition-all shadow-lg shadow-emerald-200 active:scale-95"
                                    >
                                        Confirm Collection
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}

function X({ size, className }: { size: number, className?: string }) {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
            <path d="M18 6 6 18"/><path d="m6 6 12 12"/>
        </svg>
    )
}
