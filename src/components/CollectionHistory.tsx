import React, { useState, useEffect } from 'react';
import { Search, Calendar, History, User, CreditCard, ChevronDown, Filter, Trash2, Printer, Download } from 'lucide-react';
import { motion } from 'motion/react';

interface RepaymentRecord {
    id: number;
    member_name: string;
    membership_no: string;
    loan_no: string;
    installment_no: number;
    amount_paid: number;
    penalty_paid: number;
    payment_date: string;
    payment_method: string;
    note: string;
}

export default function CollectionHistory() {
    const [history, setHistory] = useState<RepaymentRecord[]>([]);
    const [loading, setLoading] = useState(false);
    const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
    const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
    const [memberSearch, setMemberSearch] = useState('');
    const [members, setMembers] = useState<any[]>([]);
    const [selectedMember, setSelectedMember] = useState<string>('');

    useEffect(() => {
        fetchMembers();
        fetchHistory();
    }, []);

    const fetchMembers = async () => {
        try {
            const res = await fetch('/api/members');
            const data = await res.json();
            setMembers(data);
        } catch (err) {
            console.error(err);
        }
    };

    const fetchHistory = async () => {
        setLoading(true);
        try {
            let url = `/api/collections/history?startDate=${startDate}&endDate=${endDate}`;
            if (selectedMember) url += `&memberId=${selectedMember}`;
            
            const res = await fetch(url, { cache: 'no-store' });
            const data = await res.json();
            setHistory(data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handlePrint = () => {
        window.print();
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm no-print">
                <div className="flex items-center gap-4">
                    <div className="p-3 bg-sky-50 text-sky-600 rounded-2xl">
                        <History size={24} />
                    </div>
                    <div>
                        <h1 className="text-xl font-black text-slate-900 tracking-tight">Collection History</h1>
                        <p className="text-xs text-slate-500 font-bold uppercase tracking-widest mt-1">Transaction Logs & Audit</p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    <button 
                        onClick={handlePrint}
                        className="flex items-center gap-2 px-5 py-2.5 bg-slate-900 text-white rounded-2xl text-xs font-bold hover:bg-slate-800 transition-all shadow-lg shadow-slate-200"
                    >
                        <Printer size={16} />
                        Print Logs
                    </button>
                </div>
            </div>

            {/* Filters */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm no-print">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div>
                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Start Date</label>
                        <div className="relative">
                            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                            <input 
                                type="date"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:ring-2 focus:ring-sky-500/20"
                            />
                        </div>
                    </div>
                    <div>
                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">End Date</label>
                        <div className="relative">
                            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                            <input 
                                type="date"
                                value={endDate}
                                onChange={(e) => setEndDate(e.target.value)}
                                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:ring-2 focus:ring-sky-500/20"
                            />
                        </div>
                    </div>
                    <div>
                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Member</label>
                        <div className="relative">
                            <User className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                            <select 
                                value={selectedMember}
                                onChange={(e) => setSelectedMember(e.target.value)}
                                className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:ring-2 focus:ring-sky-500/20 appearance-none"
                            >
                                <option value="">All Members</option>
                                {members.map(m => (
                                    <option key={m.id} value={m.id}>{m.name} ({m.membership_no})</option>
                                ))}
                            </select>
                            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={14} />
                        </div>
                    </div>
                    <div className="flex items-end">
                        <button 
                            onClick={fetchHistory}
                            className="w-full flex items-center justify-center gap-2 px-5 py-2.5 bg-sky-500 text-white rounded-xl text-xs font-bold hover:bg-sky-600 transition-all shadow-lg shadow-sky-500/20"
                        >
                            <Filter size={16} />
                            Apply Filters
                        </button>
                    </div>
                </div>
            </div>

            {/* List Table */}
            <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm overflow-hidden min-h-[400px]">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">
                            <tr>
                                <th className="px-8 py-5">Date / Time</th>
                                <th className="px-8 py-5">Member Detail</th>
                                <th className="px-8 py-5">Loan Info</th>
                                <th className="px-8 py-5 text-right">Amount</th>
                                <th className="px-8 py-5 text-right">Penalty</th>
                                <th className="px-8 py-5">Method</th>
                                <th className="px-8 py-5">Note</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr>
                                    <td colSpan={7} className="px-8 py-20 text-center">
                                        <div className="flex flex-col items-center gap-3">
                                            <div className="w-8 h-8 border-[3px] border-sky-500 border-t-transparent rounded-full animate-spin" />
                                            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Scanning Repayment History...</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : history.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-8 py-20 text-center">
                                        <div className="flex flex-col items-center gap-4">
                                            <div className="w-16 h-16 bg-slate-50 text-slate-200 rounded-full flex items-center justify-center">
                                                <History size={32} />
                                            </div>
                                            <div>
                                                <p className="text-sm font-black text-slate-900 uppercase tracking-tight">No collection records found</p>
                                                <p className="text-xs text-slate-400 font-medium">Try adjusting your filters or date range</p>
                                            </div>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                history.map((record) => (
                                    <tr key={record.id} className="group hover:bg-slate-50/50 transition-colors">
                                        <td className="px-8 py-5">
                                            <p className="text-xs font-black text-slate-900 leading-none mb-1">
                                                {new Date(record.payment_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                                            </p>
                                            <p className="text-[10px] font-bold text-slate-400">
                                                {new Date(record.payment_date).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                                            </p>
                                        </td>
                                        <td className="px-8 py-5">
                                            <p className="text-xs font-black text-slate-900 uppercase leading-none mb-1">{record.member_name}</p>
                                            <p className="text-[10px] font-bold text-sky-500 tracking-tighter">{record.membership_no}</p>
                                        </td>
                                        <td className="px-8 py-5">
                                            <div className="flex items-center gap-2">
                                                <CreditCard size={12} className="text-slate-300" />
                                                <span className="text-[10px] font-black text-slate-600 tracking-widest uppercase">{record.loan_no}</span>
                                                <span className="text-[10px] px-1.5 py-0.5 bg-slate-100 text-slate-500 rounded font-black"># {record.installment_no}</span>
                                            </div>
                                        </td>
                                        <td className="px-8 py-5 text-right">
                                            <p className="text-xs font-black text-emerald-600">${record.amount_paid.toLocaleString()}</p>
                                        </td>
                                        <td className="px-8 py-5 text-right">
                                            <p className={`text-xs font-black ${record.penalty_paid > 0 ? 'text-rose-500' : 'text-slate-300'}`}>
                                                ${record.penalty_paid.toLocaleString()}
                                            </p>
                                        </td>
                                        <td className="px-8 py-5">
                                            <span className="text-[10px] font-black bg-slate-100 text-slate-600 px-2 py-1 rounded-lg uppercase tracking-widest">
                                                {record.payment_method}
                                            </span>
                                        </td>
                                        <td className="px-8 py-5 max-w-[200px]">
                                            <p className="text-xs text-slate-500 font-medium truncate italic">
                                                {record.note || 'No description'}
                                            </p>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <style dangerouslySetInnerHTML={{ __html: `
                @media print {
                    .no-print { display: none !important; }
                    body { background: white !important; }
                    .bg-white { box-shadow: none !important; border: 1px solid #e2e8f0 !important; }
                }
            `}} />
        </div>
    );
}
