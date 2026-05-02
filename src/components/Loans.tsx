import React, { useState, useEffect } from 'react';
import { HandCoins, Plus, Search, FileText, CheckCircle, Clock, X, TrendingUp, PieChart, DollarSign, Activity } from 'lucide-react';
import { Loan, Member } from '../types';

interface LoansProps {
    onRefresh?: () => void;
}

export default function Loans({ onRefresh }: LoansProps) {
    const [loans, setLoans] = useState<Loan[]>([]);
    const [members, setMembers] = useState<Member[]>([]);
    const [showModal, setShowModal] = useState(false);
    const [showReportModal, setShowReportModal] = useState(false);
    const [reportData, setReportData] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [interestTypeFilter, setInterestTypeFilter] = useState('all');
    
    const [formData, setFormData] = useState({ 
        member_id: '', 
        principal_amount: '', 
        interest_rate: '10', 
        interest_type: 'flat', 
        duration_months: '12' 
    });
    
    const [selectedLoan, setSelectedLoan] = useState<Loan | null>(null);
    const [installments, setInstallments] = useState<any[]>([]);
    const [showInstallments, setShowInstallments] = useState(false);

    const fetchInstallments = async (loanId: number) => {
        const res = await fetch(`/api/loans/${loanId}/installments`);
        const data = await res.json();
        setInstallments(data);
        setShowInstallments(true);
    };

    const handleCollect = async (id: number, amount: number) => {
        setLoading(true);
        try {
            await fetch('/api/installments/collect', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ installment_id: id, amount_paid: amount, penalty_amount: 0 })
            });
            fetchInstallments(selectedLoan!.id);
            if (onRefresh) onRefresh();
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchLoans();
        fetchMembers();
    }, []);

    const fetchLoans = async () => {
        const res = await fetch('/api/loans');
        const data = await res.json();
        setLoans(data);
    };

    const fetchMembers = async () => {
        const res = await fetch('/api/members');
        const data = await res.json();
        setMembers(data);
    };

    const filteredLoans = loans.filter(loan => {
        const matchesSearch = 
            loan.loan_no.toLowerCase().includes(searchTerm.toLowerCase()) ||
            loan.member_name.toLowerCase().includes(searchTerm.toLowerCase());
        
        const matchesStatus = statusFilter === 'all' || loan.status === statusFilter;
        const matchesInterest = interestTypeFilter === 'all' || loan.interest_type === interestTypeFilter;
        
        return matchesSearch && matchesStatus && matchesInterest;
    });

    const fetchReport = async () => {
        setLoading(true);
        try {
            const res = await fetch('/api/reports/loan-portfolio');
            const data = await res.json();
            setReportData(data);
            setShowReportModal(true);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            const res = await fetch('/api/loans', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });
            if (res.ok) {
                setShowModal(false);
                setFormData({ member_id: '', principal_amount: '', interest_rate: '10', interest_type: 'flat', duration_months: '12' });
                fetchLoans();
                if (onRefresh) onRefresh();
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Credit Portfolio</h1>
                    <p className="text-slate-500 text-sm">Monitoring disbursed capital and repayment streams</p>
                </div>
                <div className="flex gap-3">
                    <button 
                        onClick={fetchReport}
                        className="flex items-center gap-2 bg-white text-slate-700 px-5 py-2.5 rounded-xl font-bold hover:bg-slate-50 transition-all border border-slate-200 shadow-sm"
                    >
                        <TrendingUp size={18} className="text-sky-500" />
                        Portfolio Report
                    </button>
                    <button 
                        onClick={() => setShowModal(true)}
                        className="flex items-center gap-2 bg-sky-500 text-white px-5 py-2.5 rounded-xl font-bold hover:bg-sky-600 transition-all shadow-lg shadow-sky-100"
                    >
                        <Plus size={18} />
                        New Application
                    </button>
                </div>
            </div>

            {/* Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-2">Total Exposure</p>
                    <h3 className="text-2xl font-bold text-slate-900 tracking-tight">${loans.reduce((s, l) => s + (l.status === 'disbursed' ? Number(l.total_payable) : 0), 0).toLocaleString()}</h3>
                </div>
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-2">In Pipeline</p>
                    <h3 className="text-2xl font-bold text-slate-900 tracking-tight">{loans.filter(l => l.status === 'applied').length}</h3>
                </div>
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-2">Active Units</p>
                    <h3 className="text-2xl font-bold text-slate-900 tracking-tight">{loans.filter(l => l.status === 'disbursed').length}</h3>
                </div>
                <div className="bg-slate-900 p-6 rounded-xl shadow-lg">
                    <p className="text-[10px] font-bold text-sky-400 uppercase tracking-[0.2em] mb-2">Avg Yield</p>
                    <h3 className="text-2xl font-bold text-white tracking-tight">10.0%</h3>
                </div>
            </div>

            {/* Registry */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="p-4 border-b border-slate-100 flex flex-wrap gap-4 items-center bg-white">
                    <div className="relative flex-1 min-w-[240px]">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                        <input 
                            type="text" 
                            placeholder="Search by ID or beneficiary..." 
                            className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-sky-500/20"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2">
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Status</label>
                            <select 
                                className="text-xs font-bold text-slate-600 bg-slate-50 border border-slate-200 px-3 py-2 rounded-lg outline-none focus:ring-2 focus:ring-sky-500/20"
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                            >
                                <option value="all">All Status</option>
                                <option value="applied">Applied</option>
                                <option value="approved">Approved</option>
                                <option value="disbursed">Disbursed</option>
                                <option value="rejected">Rejected</option>
                                <option value="closed">Closed</option>
                            </select>
                        </div>
                        <div className="flex items-center gap-2">
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Interest</label>
                            <select 
                                className="text-xs font-bold text-slate-600 bg-slate-50 border border-slate-200 px-3 py-2 rounded-lg outline-none focus:ring-2 focus:ring-sky-500/20"
                                value={interestTypeFilter}
                                onChange={(e) => setInterestTypeFilter(e.target.value)}
                            >
                                <option value="all">All Methods</option>
                                <option value="flat">Flat</option>
                                <option value="declining">Declining</option>
                            </select>
                        </div>
                    </div>
                </div>
                <table className="w-full text-left">
                    <thead className="bg-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em]">
                        <tr>
                            <th className="px-6 py-4">Reference ID</th>
                            <th className="px-6 py-4">Beneficiary</th>
                            <th className="px-6 py-4">Capital Structure</th>
                            <th className="px-6 py-4">System Status</th>
                            <th className="px-6 py-4 text-right">Maintenance</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {filteredLoans.map(loan => (
                            <tr key={loan.id} className="hover:bg-slate-50/50 transition-colors">
                                <td className="px-6 py-4">
                                    <p className="font-bold text-slate-900 text-sm whitespace-nowrap">{loan.loan_no}</p>
                                    <p className="text-[10px] text-sky-600 font-bold tracking-widest uppercase">{loan.interest_type}</p>
                                </td>
                                <td className="px-6 py-4">
                                    <p className="text-sm font-bold text-slate-800">{loan.member_name}</p>
                                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">ID: {loan.membership_no}</p>
                                </td>
                                <td className="px-6 py-4">
                                    <p className="text-sm font-bold text-slate-900">${Number(loan.principal_amount).toLocaleString()}</p>
                                    <p className="text-[10px] text-slate-500 font-medium whitespace-nowrap">{loan.duration_months} MONTHS @ {loan.interest_rate}%</p>
                                </td>
                                <td className="px-6 py-4 text-sm">
                                    <span className={`px-2 py-1 text-[10px] font-bold rounded uppercase tracking-wide ${
                                        loan.status === 'disbursed' ? 'bg-emerald-50 text-emerald-600' :
                                        loan.status === 'applied' ? 'bg-sky-50 text-sky-600' :
                                        loan.status === 'approved' ? 'bg-indigo-50 text-indigo-600' :
                                        'bg-slate-50 text-slate-500'
                                    }`}>
                                        {loan.status}
                                    </span>
                                </td>
                                <td className="px-6 py-4 text-right">
                                    <div className="flex justify-end gap-2">
                                        <button 
                                            onClick={() => { setSelectedLoan(loan); fetchInstallments(loan.id); }}
                                            className="px-3 py-1.5 bg-slate-50 text-slate-600 text-[10px] font-bold rounded hover:bg-slate-100 transition-colors border border-slate-200 uppercase tracking-widest flex items-center gap-2"
                                        >
                                            <Clock size={12} /> Registry
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Installments Modal */}
            {showInstallments && selectedLoan && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-md" onClick={() => setShowInstallments(false)} />
                    <div className="relative bg-white w-full max-w-3xl rounded-xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 border border-slate-200">
                        <div className="p-8 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                            <div>
                                <h3 className="text-xl font-bold text-slate-900 tracking-tight">Amortization Schedule</h3>
                                <p className="text-xs text-slate-500 font-medium uppercase tracking-widest mt-1">Instrument: {selectedLoan.loan_no} | Beneficiary: {selectedLoan.member_name}</p>
                            </div>
                            <button onClick={() => setShowInstallments(false)} className="p-2 hover:bg-slate-200 rounded-lg transition-colors">
                                <X size={20} className="text-slate-400" />
                            </button>
                        </div>
                        <div className="p-0 max-h-[60vh] overflow-y-auto">
                            <table className="w-full text-left">
                                <thead className="bg-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em] sticky top-0 z-10 border-b border-slate-100">
                                    <tr>
                                        <th className="px-6 py-4">#</th>
                                        <th className="px-6 py-4">Due Date</th>
                                        <th className="px-6 py-4">Due</th>
                                        <th className="px-6 py-4">Paid</th>
                                        <th className="px-6 py-4">Penalty</th>
                                        <th className="px-6 py-4">Status</th>
                                        <th className="px-6 py-4 text-right">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {installments.length > 0 ? installments.map((inst, i) => (
                                        <tr key={inst.id} className="hover:bg-slate-50/50 transition-colors">
                                            <td className="px-6 py-4 text-sm font-bold text-slate-900">{inst.installment_no}</td>
                                            <td className="px-6 py-4 text-xs font-bold text-slate-500">{new Date(inst.due_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).toUpperCase()}</td>
                                            <td className="px-6 py-4 text-sm font-bold text-slate-900">${inst.amount_due}</td>
                                            <td className="px-6 py-4 text-sm font-bold text-emerald-600">${inst.amount_paid || 0}</td>
                                            <td className="px-6 py-4 text-sm font-bold text-rose-600">${inst.penalty_amount || 0}</td>
                                            <td className="px-6 py-4">
                                                <span className={`px-2 py-0.5 text-[10px] font-bold rounded uppercase tracking-wider ${
                                                    inst.status === 'paid' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
                                                }`}>
                                                    {inst.status}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                {inst.status !== 'paid' && (
                                                    <button 
                                                        onClick={() => handleCollect(inst.id, inst.amount_due)}
                                                        className="bg-sky-500 text-white px-3 py-1.5 text-[10px] font-bold rounded hover:bg-sky-600 transition-all uppercase tracking-widest shadow-md shadow-sky-100"
                                                    >
                                                        Collect
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    )) : (
                                        <tr>
                                            <td colSpan={5} className="p-10 text-center text-slate-400 text-sm font-medium italic">No active streams detected. Disbursement authorization required.</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {/* Portfolio Report Modal */}
            {showReportModal && reportData && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-md" onClick={() => setShowReportModal(false)} />
                    <div className="relative bg-white w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 border border-slate-200">
                        <div className="p-8 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                            <div className="flex items-center gap-3">
                                <div className="p-2.5 bg-sky-500 rounded-xl text-white shadow-lg shadow-sky-100">
                                    <TrendingUp size={24} />
                                </div>
                                <div>
                                    <h3 className="text-xl font-bold text-slate-900 tracking-tight">Loan Portfolio Analysis</h3>
                                    <p className="text-xs text-slate-500 font-bold uppercase tracking-widest mt-0.5">Comprehensive Risk & Performance Matrix</p>
                                </div>
                            </div>
                            <button onClick={() => setShowReportModal(false)} className="p-2 hover:bg-slate-200 rounded-lg transition-colors">
                                <X size={20} className="text-slate-400" />
                            </button>
                        </div>
                        
                        <div className="p-8 space-y-8">
                            {/* Summary Cards */}
                            <div className="grid grid-cols-2 gap-6">
                                <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100">
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-3">Gross Disbursed</p>
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 bg-emerald-100 text-emerald-600 rounded-lg">
                                            <DollarSign size={18} />
                                        </div>
                                        <h4 className="text-2xl font-bold text-slate-900 tracking-tight">${Number(reportData.totalDisbursed).toLocaleString()}</h4>
                                    </div>
                                </div>
                                <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100">
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-3">Portfolio At Risk (PAR)</p>
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 bg-rose-100 text-rose-600 rounded-lg">
                                            <Activity size={18} />
                                        </div>
                                        <h4 className="text-2xl font-bold text-slate-900 tracking-tight">${Number(reportData.totalOutstanding).toLocaleString()}</h4>
                                    </div>
                                </div>
                            </div>

                            {/* Status Breakdown */}
                            <div className="space-y-4">
                                <div className="flex items-center justify-between">
                                    <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">Asset Composition by Status</h5>
                                    <PieChart size={14} className="text-slate-300" />
                                </div>
                                <div className="grid grid-cols-1 gap-3">
                                    {reportData.statusBreakdown.map((item: any) => (
                                        <div key={item.status} className="flex items-center justify-between p-4 bg-white border border-slate-100 rounded-xl hover:border-sky-200 transition-colors shadow-sm">
                                            <div className="flex items-center gap-3">
                                                <div className={`w-2.5 h-2.5 rounded-full ${
                                                    item.status === 'disbursed' ? 'bg-emerald-400' :
                                                    item.status === 'applied' ? 'bg-sky-400' :
                                                    item.status === 'approved' ? 'bg-indigo-400' :
                                                    'bg-slate-300'
                                                }`} />
                                                <div>
                                                    <p className="text-sm font-bold text-slate-900 capitalize">{item.status}</p>
                                                    <p className="text-[10px] text-slate-400 font-medium uppercase">{item.count} Active Units</p>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-sm font-bold text-slate-900">${Number(item.totalPrincipal).toLocaleString()}</p>
                                                <div className="w-32 h-1.5 bg-slate-100 rounded-full mt-2 overflow-hidden">
                                                    <div 
                                                        className={`h-full rounded-full ${
                                                            item.status === 'disbursed' ? 'bg-emerald-400' :
                                                            item.status === 'applied' ? 'bg-sky-400' :
                                                            item.status === 'approved' ? 'bg-indigo-400' :
                                                            'bg-slate-300'
                                                        }`}
                                                        style={{ width: `${(item.totalPrincipal / reportData.totalDisbursed) * 100}%` }}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <button 
                                onClick={() => window.print()}
                                className="w-full py-4 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-all shadow-xl shadow-slate-200 uppercase tracking-[0.2em] text-xs flex items-center justify-center gap-3"
                            >
                                <FileText size={16} />
                                Print Detailed Portfolio
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Application Modal */}
            {showModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-md" onClick={() => setShowModal(false)} />
                    <div className="relative bg-white w-full max-w-2xl rounded-xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 border border-slate-200">
                        <div className="p-8 border-b border-slate-100 flex items-center justify-between bg-slate-900 text-white">
                            <div>
                                <h3 className="text-xl font-bold tracking-tight">Credit Underwriting</h3>
                                <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mt-1">New Asset Generation</p>
                            </div>
                            <button onClick={() => setShowModal(false)} className="p-2 hover:bg-white/10 rounded-lg transition-colors">
                                <X size={20} />
                            </button>
                        </div>
                        
                        <form onSubmit={handleSubmit} className="p-8 space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">Select Entity</label>
                                    <select 
                                        required
                                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-sky-500 transition-all text-sm font-bold text-slate-700"
                                        value={formData.member_id}
                                        onChange={e => setFormData({...formData, member_id: e.target.value})}
                                    >
                                        <option value="">Search Beneficiary...</option>
                                        {members.map(m => (
                                            <option key={m.id} value={m.id}>{m.name} ({m.membership_no})</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">Principal Capital ($)</label>
                                    <input 
                                        type="number" 
                                        required
                                        placeholder="0.00"
                                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-sky-500 transition-all font-bold text-slate-900"
                                        value={formData.principal_amount}
                                        onChange={e => setFormData({...formData, principal_amount: e.target.value})}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">Interest Markup (%)</label>
                                    <input 
                                        type="number" 
                                        required
                                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-sky-500 transition-all text-sm font-bold"
                                        value={formData.interest_rate}
                                        onChange={e => setFormData({...formData, interest_rate: e.target.value})}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">Term Horizon (Months)</label>
                                    <input 
                                        type="number" 
                                        required
                                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-sky-500 transition-all text-sm font-bold"
                                        value={formData.duration_months}
                                        onChange={e => setFormData({...formData, duration_months: e.target.value})}
                                    />
                                </div>
                                <div className="space-y-2 md:col-span-2">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">Interest Methodology</label>
                                    <div className="flex gap-4">
                                        <label className={`flex-1 flex items-center gap-3 p-3 rounded-lg border transition-all cursor-pointer ${formData.interest_type === 'flat' ? 'bg-sky-50 border-sky-200 text-sky-700' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
                                            <input 
                                                type="radio" 
                                                name="interest_type" 
                                                className="accent-sky-500"
                                                checked={formData.interest_type === 'flat'} 
                                                onChange={() => setFormData({...formData, interest_type: 'flat'})}
                                            />
                                            <span className="text-[11px] font-bold uppercase tracking-[0.1em]">Flat Balance</span>
                                        </label>
                                        <label className={`flex-1 flex items-center gap-3 p-3 rounded-lg border transition-all cursor-pointer ${formData.interest_type === 'declining' ? 'bg-sky-50 border-sky-200 text-sky-700' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
                                            <input 
                                                type="radio" 
                                                name="interest_type" 
                                                className="accent-sky-500"
                                                checked={formData.interest_type === 'declining'} 
                                                onChange={() => setFormData({...formData, interest_type: 'declining'})}
                                            />
                                            <span className="text-[11px] font-bold uppercase tracking-[0.1em]">Declining Principal</span>
                                        </label>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-slate-50 p-6 rounded-xl border border-slate-200">
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-4">Underwriting Projection</p>
                                <div className="flex justify-between">
                                    <div>
                                        <p className="text-[10px] text-slate-500 font-bold uppercase mb-1">Periodic Stream</p>
                                        <p className="text-2xl font-bold text-sky-600 tracking-tight">
                                            ${formData.principal_amount ? 
                                                (() => {
                                                    const p = Number(formData.principal_amount);
                                                    const r = Number(formData.interest_rate);
                                                    const n = Number(formData.duration_months);
                                                    if (n <= 0) return '0.00';
                                                    if (formData.interest_type === 'flat') {
                                                        const totalInterest = (p * r * n) / 1200;
                                                        return ((p + totalInterest) / n).toFixed(2);
                                                    } else {
                                                        const mr = r / 1200;
                                                        if (mr === 0) return (p / n).toFixed(2);
                                                        return ((p * mr * Math.pow(1 + mr, n)) / (Math.pow(1 + mr, n) - 1)).toFixed(2);
                                                    }
                                                })()
                                                : '0.00'
                                            }
                                        </p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-[10px] text-slate-500 font-bold uppercase mb-1">Gross Lifecycle Value</p>
                                        <p className="text-2xl font-bold text-slate-900 tracking-tight">
                                            ${formData.principal_amount ? 
                                                (() => {
                                                    const p = Number(formData.principal_amount);
                                                    const r = Number(formData.interest_rate);
                                                    const n = Number(formData.duration_months);
                                                    if (formData.interest_type === 'flat') {
                                                        const totalInterest = (p * r * n) / 1200;
                                                        return (p + totalInterest).toFixed(2);
                                                    } else {
                                                        const mr = r / 1200;
                                                        if (mr === 0) return p.toFixed(2);
                                                        const emi = (p * mr * Math.pow(1 + mr, n)) / (Math.pow(1 + mr, n) - 1);
                                                        return (emi * n).toFixed(2);
                                                    }
                                                })()
                                                : '0.00'
                                            }
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <button 
                                type="submit"
                                disabled={loading}
                                className="w-full py-4 bg-sky-500 text-white font-bold rounded-lg hover:bg-sky-600 transition-all shadow-xl shadow-sky-100 disabled:opacity-50 uppercase tracking-[0.2em] text-xs"
                            >
                                {loading ? 'Processing Underwriting...' : 'Authorize Disbursement'}
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
