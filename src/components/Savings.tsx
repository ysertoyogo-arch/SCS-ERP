import React, { useState, useEffect } from 'react';
import { Wallet, Search, ArrowUpCircle, ArrowDownCircle, History, X } from 'lucide-react';
import { SavingsAccount } from '../types';

interface SavingsProps {
    onRefresh?: () => void;
}

export default function Savings({ onRefresh }: SavingsProps) {
    const [accounts, setAccounts] = useState<SavingsAccount[]>([]);
    const [showModal, setShowModal] = useState(false);
    const [loading, setLoading] = useState(false);
    const [selectedAccount, setSelectedAccount] = useState<SavingsAccount | null>(null);
    const [txType, setTxType] = useState<'deposit' | 'withdrawal'>('deposit');
    
    const [formData, setFormData] = useState({
        amount: '',
        description: ''
    });

    useEffect(() => {
        fetchAccounts();
    }, []);

    const fetchAccounts = async () => {
        const res = await fetch('/api/savings', { cache: 'no-store' });
        const data = await res.json();
        setAccounts(data);
    };

    const handleTransaction = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedAccount) return;
        setLoading(true);
        try {
            const res = await fetch('/api/savings/transaction', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    account_id: selectedAccount.id,
                    type: txType,
                    amount: formData.amount,
                    description: formData.description,
                    user_id: 1 // Default admin ID for demo
                })
            });
            if (res.ok) {
                setShowModal(false);
                setFormData({ amount: '', description: '' });
                fetchAccounts();
                if (onRefresh) onRefresh();
            } else {
                const data = await res.json();
                alert(data.error);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const openModal = (acc: SavingsAccount, type: 'deposit' | 'withdrawal') => {
        setSelectedAccount(acc);
        setTxType(type);
        setShowModal(true);
    };

    return (
        <div className="space-y-8 animate-in slide-in-from-bottom-4 duration-500">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Savings Core</h1>
                    <p className="text-slate-500 text-sm">Managing liquidity across 48 branch clusters</p>
                </div>
            </div>

            {/* Performance Indicators */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-slate-900 p-8 rounded-xl text-white shadow-xl relative overflow-hidden group">
                    <div className="relative z-10">
                        <p className="text-[10px] font-bold text-sky-400 uppercase tracking-[0.2em] mb-2">Portfolio Volume</p>
                        <h2 className="text-4xl font-bold tracking-tight">${accounts.reduce((sum, acc) => sum + Number(acc.balance), 0).toLocaleString()}</h2>
                        <div className="mt-4 flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-emerald-400" />
                            <span className="text-xs text-slate-400 font-semibold tracking-wide uppercase">Operational Standard</span>
                        </div>
                    </div>
                    <Wallet size={120} className="absolute -bottom-6 -right-6 text-slate-800 opacity-50 group-hover:scale-110 transition-transform duration-500" />
                </div>
                
                <div className="bg-white p-8 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between group hover:border-sky-200 transition-colors">
                    <div>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em] mb-2">Total Registers</p>
                        <h2 className="text-3xl font-bold text-slate-900 tracking-tight">{accounts.length}</h2>
                    </div>
                </div>

                <div className="bg-white p-8 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between group hover:border-emerald-200 transition-colors">
                    <div>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em] mb-2">Active Savers</p>
                        <h2 className="text-3xl font-bold text-slate-900 tracking-tight">{accounts.filter(a => Number(a.balance) > 0).length}</h2>
                    </div>
                </div>
            </div>

            {/* Filters */}
            <div className="flex gap-4 p-4 bg-white rounded-2xl shadow-sm border border-gray-100">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input 
                        type="text" 
                        placeholder="Search accounts by membership number or name..."
                        className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                    />
                </div>
            </div>

            {/* Savings Table */}
            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
                <table className="w-full text-left">
                    <thead className="bg-gray-50 text-xs font-bold text-gray-400 uppercase tracking-widest">
                        <tr>
                            <th className="px-6 py-4">Account Holder</th>
                            <th className="px-6 py-4">Account No</th>
                            <th className="px-6 py-4">Current Balance</th>
                            <th className="px-6 py-4 text-right">Quick Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                        {accounts.map(acc => (
                            <tr key={acc.id} className="hover:bg-gray-50 transition-colors">
                                <td className="px-6 py-4">
                                    <p className="font-bold text-gray-900">{acc.member_name}</p>
                                    <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">ID: {acc.membership_no}</p>
                                </td>
                                <td className="px-6 py-4">
                                    <span className="font-mono text-xs font-bold bg-gray-100 px-2 py-1 rounded text-gray-600">{acc.account_no}</span>
                                </td>
                                <td className="px-6 py-4 font-bold text-gray-900">
                                    ${Number(acc.balance).toLocaleString()}
                                </td>
                                <td className="px-6 py-4 text-right">
                                    <div className="flex items-center justify-end gap-2">
                                        <button 
                                            onClick={() => openModal(acc, 'deposit')}
                                            className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-600 text-xs font-bold rounded-lg hover:bg-emerald-100 transition-colors"
                                        >
                                            <ArrowUpCircle size={14} /> Deposit
                                        </button>
                                        <button 
                                            onClick={() => openModal(acc, 'withdrawal')}
                                            className="flex items-center gap-1.5 px-3 py-1.5 bg-orange-50 text-orange-600 text-xs font-bold rounded-lg hover:bg-orange-100 transition-colors"
                                        >
                                            <ArrowDownCircle size={14} /> Withdraw
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Transaction Modal */}
            {showModal && selectedAccount && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm" onClick={() => setShowModal(false)} />
                    <div className="relative bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
                        <div className={`p-6 border-b border-gray-100 text-white ${txType === 'deposit' ? 'bg-emerald-600' : 'bg-orange-600'}`}>
                            <div className="flex items-center justify-between mb-2">
                                <h3 className="text-xl font-bold capitalize">{txType} Funds</h3>
                                <button onClick={() => setShowModal(false)} className="p-1 hover:bg-white/10 rounded-lg">
                                    <X size={20} />
                                </button>
                            </div>
                            <div className="p-3 bg-white/10 rounded-xl">
                                <p className="text-xs opacity-80 uppercase tracking-widest font-bold">Account Holder</p>
                                <p className="text-lg font-bold">{selectedAccount.member_name}</p>
                                <p className="text-xs opacity-90">{selectedAccount.account_no} | Balance: ${selectedAccount.balance.toLocaleString()}</p>
                            </div>
                        </div>
                        
                        <form onSubmit={handleTransaction} className="p-8 space-y-6">
                            <div className="space-y-2">
                                <label className="text-sm font-bold text-gray-700">Amount ($)</label>
                                <div className="relative">
                                    <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-gray-400">$</span>
                                    <input 
                                        type="number" 
                                        required
                                        min="0.01"
                                        step="0.01"
                                        autoFocus
                                        className="w-full pl-8 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 transition-all text-xl font-bold"
                                        value={formData.amount}
                                        onChange={e => setFormData({...formData, amount: e.target.value})}
                                    />
                                </div>
                            </div>
                            
                            <div className="space-y-2">
                                <label className="text-sm font-bold text-gray-700">Description (Optional)</label>
                                <textarea 
                                    className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                                    placeholder="e.g. Weekly contribution"
                                    value={formData.description}
                                    onChange={e => setFormData({...formData, description: e.target.value})}
                                />
                            </div>

                            <button 
                                type="submit"
                                disabled={loading}
                                className={`w-full py-4 rounded-xl font-bold text-white shadow-lg transition-all disabled:opacity-50 ${
                                    txType === 'deposit' ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-100' : 'bg-orange-600 hover:bg-orange-700 shadow-orange-100'
                                }`}
                            >
                                {loading ? 'Processing...' : `Confirm ${txType}`}
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
