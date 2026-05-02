import React from 'react';
import { Users, Wallet, HandCoins, CreditCard, PieChart, Activity, DollarSign, Calendar } from 'lucide-react';
import { DashboardStats } from '../types';

interface DashboardProps {
    stats: DashboardStats | null;
}

export default function Dashboard({ stats }: DashboardProps) {
    const activeMemberCount = (stats?.memberStatus || []).find(s => s.status === 'active')?.count || 0;
    
    const cards = [
        { 
            label: 'Active Members', 
            value: activeMemberCount, 
            icon: Users, 
            color: 'bg-blue-500',
            status: stats?.memberStatus || []
        },
        { 
            label: 'Disbursed Loans', 
            value: stats?.activeLoans || 0, 
            icon: HandCoins, 
            color: 'bg-emerald-500',
            status: stats?.loanStatus || []
        },
        { 
            label: 'Savings Balance', 
            value: `$${(stats?.totalSavings || 0).toLocaleString()}`, 
            icon: Wallet, 
            color: 'bg-orange-500',
            status: [
                { status: 'Active Accounts', count: stats?.savingsStats?.activeAccounts || 0 },
                { status: 'Total Volume', count: stats?.savingsStats?.totalAccounts || 0 }
            ]
        },
        { 
            label: 'Daily Collection', 
            value: `$${(stats?.dailyCollection || 0).toLocaleString()}`, 
            icon: CreditCard, 
            color: 'bg-indigo-500',
            status: [{ status: 'Items Collected', count: stats?.dailyCount || 0 }]
        },
    ];

    return (
        <div className="space-y-8 pb-12 animate-in fade-in duration-500">
            <div>
                <h1 className="text-2xl font-bold text-slate-900 tracking-tight">System Overview</h1>
                <p className="text-slate-500 text-sm">Real-time aggregate data across all operations</p>
            </div>

            {/* Quick Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {cards.map((card, i) => (
                    <div key={i} className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 group hover:shadow-md transition-shadow">
                        <div className="flex items-start justify-between mb-4">
                            <div className={`p-3 rounded-xl ${card.color} text-white shadow-lg shadow-${card.color.split('-')[1]}-100`}>
                                <card.icon size={22} />
                            </div>
                        </div>
                        <p className="text-xs font-semibold text-slate-500 mb-1 uppercase tracking-wider">{card.label}</p>
                        <h3 className="text-2xl font-bold text-slate-900">{card.value}</h3>
                        
                        {/* Status Breakdown Bar */}
                        <div className="mt-4 flex gap-1 h-1.5 rounded-full overflow-hidden bg-slate-100">
                            {card.status.map((st, idx) => {
                                const total = typeof card.value === 'number' ? card.value : (card.status.reduce((acc, s) => acc + s.count, 0));
                                return (
                                    <div 
                                        key={idx}
                                        style={{ width: `${total > 0 ? (st.count / total) * 100 : 0}%` }}
                                        className={`h-full ${
                                            st.status === 'active' || st.status === 'disbursed' || st.status === 'Active Accounts' || st.status === 'Items Collected' ? 'bg-emerald-400' :
                                            st.status === 'pending' || st.status === 'applied' ? 'bg-sky-400' :
                                            st.status === 'rejected' || st.status === 'cancelled' ? 'bg-rose-400' : 'bg-slate-300'
                                        }`}
                                        title={`${st.status}: ${st.count}`}
                                    />
                                );
                            })}
                        </div>
                    </div>
                ))}
            </div>

            {/* Comprehensive Report Summary Row */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Credit Risk Summary */}
                <div className="bg-emerald-50/50 p-8 rounded-3xl border border-emerald-100">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="p-2.5 bg-emerald-500 rounded-xl text-white shadow-lg shadow-emerald-200">
                            <HandCoins size={20} />
                        </div>
                        <div>
                            <h4 className="text-sm font-bold text-slate-900">Credit Overview</h4>
                            <p className="text-[10px] text-emerald-600 font-bold uppercase tracking-widest">Portfolio Analytics</p>
                        </div>
                    </div>
                    <div className="space-y-4">
                        <div className="flex justify-between items-end">
                            <span className="text-xs font-bold text-slate-500">Gross Disbursed</span>
                            <span className="text-lg font-bold text-slate-900">${(stats?.portfolioSummary?.totalDisbursed || 0).toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between items-end">
                            <span className="text-xs font-bold text-slate-500">Portfolio at Risk</span>
                            <span className="text-lg font-bold text-rose-600">${(stats?.portfolioSummary?.totalOutstanding || 0).toLocaleString()}</span>
                        </div>
                        <div className="pt-4 border-t border-emerald-100">
                            <div className="flex justify-between text-[10px] font-bold text-emerald-600 uppercase mb-2">
                                <span>Recovery Rate</span>
                                <span>{stats?.portfolioSummary?.totalDisbursed ? Math.round(((stats.portfolioSummary.totalDisbursed - stats.portfolioSummary.totalOutstanding) / stats.portfolioSummary.totalDisbursed) * 100) : 0}%</span>
                            </div>
                            <div className="h-1.5 bg-emerald-100 rounded-full overflow-hidden">
                                <div 
                                    className="h-full bg-emerald-500" 
                                    style={{ width: `${stats?.portfolioSummary?.totalDisbursed ? ((stats.portfolioSummary.totalDisbursed - stats.portfolioSummary.totalOutstanding) / stats.portfolioSummary.totalDisbursed) * 100 : 0}%` }}
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Savings Liquidity Summary */}
                <div className="bg-amber-50/50 p-8 rounded-3xl border border-amber-100">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="p-2.5 bg-amber-500 rounded-xl text-white shadow-lg shadow-amber-200">
                            <Wallet size={20} />
                        </div>
                        <div>
                            <h4 className="text-sm font-bold text-slate-900">Savings Liquidity</h4>
                            <p className="text-[10px] text-amber-600 font-bold uppercase tracking-widest">Capital Base</p>
                        </div>
                    </div>
                    <div className="space-y-4">
                        <div className="flex justify-between items-end">
                            <span className="text-xs font-bold text-slate-500">Total Deposits</span>
                            <span className="text-lg font-bold text-slate-900">${(stats?.totalSavings || 0).toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between items-end">
                            <span className="text-xs font-bold text-slate-500">Active Contributors</span>
                            <span className="text-lg font-bold text-slate-900">{stats?.savingsStats?.activeAccounts || 0}</span>
                        </div>
                        <div className="pt-4 border-t border-amber-100">
                            <div className="flex justify-between text-[10px] font-bold text-amber-600 uppercase mb-2">
                                <span>Account Utilization</span>
                                <span>{stats?.savingsStats?.totalAccounts ? Math.round((stats.savingsStats.activeAccounts / stats.savingsStats.totalAccounts) * 100) : 0}%</span>
                            </div>
                            <div className="h-1.5 bg-amber-100 rounded-full overflow-hidden">
                                <div 
                                    className="h-full bg-amber-400" 
                                    style={{ width: `${stats?.savingsStats?.totalAccounts ? (stats.savingsStats.activeAccounts / stats.savingsStats.totalAccounts) * 100 : 0}%` }}
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Member Identity Summary */}
                <div className="bg-indigo-50/50 p-8 rounded-3xl border border-indigo-100">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="p-2.5 bg-indigo-500 rounded-xl text-white shadow-lg shadow-indigo-200">
                            <Users size={20} />
                        </div>
                        <div>
                            <h4 className="text-sm font-bold text-slate-900">Membership Summary</h4>
                            <p className="text-[10px] text-indigo-600 font-bold uppercase tracking-widest">Demographics</p>
                        </div>
                    </div>
                    <div className="space-y-4">
                        <div className="flex justify-between items-end">
                            <span className="text-xs font-bold text-slate-500">Total Registered</span>
                            <span className="text-lg font-bold text-slate-900">{stats?.totalMembers || 0}</span>
                        </div>
                        <div className="flex justify-between items-end">
                            <span className="text-xs font-bold text-slate-500">Pending Verification</span>
                            <span className="text-lg font-bold text-indigo-600">{(stats?.memberStatus || []).find(s => s.status === 'pending')?.count || 0}</span>
                        </div>
                        <div className="pt-4 border-t border-indigo-100">
                            <div className="flex justify-between text-[10px] font-bold text-indigo-600 uppercase mb-2">
                                <span>Activation Rate</span>
                                <span>{stats?.totalMembers ? Math.round((((stats?.memberStatus || []).find(s => s.status === 'active')?.count || 0) / stats.totalMembers) * 100) : 0}%</span>
                            </div>
                            <div className="h-1.5 bg-indigo-100 rounded-full overflow-hidden">
                                <div 
                                    className="h-full bg-indigo-500" 
                                    style={{ width: `${stats?.totalMembers ? (((stats?.memberStatus || []).find(s => s.status === 'active')?.count || 0) / stats.totalMembers) * 100 : 0}%` }}
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Recent Activity */}
                <div className="lg:col-span-2 bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden flex flex-col">
                    <div className="p-8 border-b border-slate-100 flex items-center justify-between">
                        <div>
                            <h3 className="font-bold text-slate-900 text-lg tracking-tight">Financial Stream</h3>
                            <p className="text-xs text-slate-400 font-medium uppercase tracking-widest mt-1">Real-time Transaction Ledger</p>
                        </div>
                        <button className="p-2 hover:bg-slate-50 rounded-xl transition-colors text-slate-400">
                            <Activity size={20} />
                        </button>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead className="bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">
                                <tr>
                                    <th className="px-8 py-5">Initiator</th>
                                    <th className="px-8 py-5 text-right">Volume</th>
                                    <th className="px-8 py-5">Classification</th>
                                    <th className="px-8 py-5">Timestamp</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {stats?.recentTransactions && stats.recentTransactions.length > 0 ? (
                                    stats.recentTransactions.map((tx, i) => (
                                        <tr key={i} className="hover:bg-slate-50/50 transition-colors group">
                                            <td className="px-8 py-5">
                                                <div className="flex items-center gap-4">
                                                    <div className="w-10 h-10 rounded-2xl bg-sky-50 flex items-center justify-center text-xs font-bold text-sky-600 border border-sky-100 group-hover:scale-110 transition-transform">
                                                        {tx.memberName.substring(0, 2).toUpperCase()}
                                                    </div>
                                                    <div className="text-sm font-bold text-slate-800 tracking-tight">{tx.memberName}</div>
                                                </div>
                                            </td>
                                            <td className="px-8 py-5 text-right">
                                                <span className="text-sm font-bold text-slate-900">${tx.amount.toLocaleString()}</span>
                                            </td>
                                            <td className="px-8 py-5">
                                                <div className="flex items-center gap-2">
                                                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                                                    <span className="text-xs text-slate-500 font-bold uppercase tracking-wider">{tx.type}</span>
                                                </div>
                                            </td>
                                            <td className="px-8 py-5">
                                                <div className="flex items-center gap-2 text-slate-400 font-bold text-[10px]">
                                                    <Calendar size={12} />
                                                    {new Date(tx.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={4} className="px-8 py-20 text-center">
                                            <p className="text-sm text-slate-400 font-bold uppercase tracking-widest">No recent transactions recorded</p>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Accuracy Breakdown */}
                <div className="space-y-6">
                    <div className="bg-slate-900 p-8 rounded-3xl text-white relative overflow-hidden group shadow-2xl shadow-slate-200">
                        <div className="relative z-10">
                            <p className="text-[10px] font-bold text-sky-400 mb-2 uppercase tracking-[0.2em]">Asset Composition</p>
                            <h4 className="text-2xl font-bold mb-4 tracking-tight">Portfolio Health</h4>
                            <div className="space-y-4">
                                <div>
                                    <div className="flex justify-between text-[10px] font-bold uppercase mb-1.5">
                                        <span className="text-slate-400">Performing Assets</span>
                                        <span className="text-emerald-400">
                                            {Math.round((( (stats?.loanStatus || []).find(s => s.status === 'disbursed')?.count || 0) / (stats?.activeLoans || 1)) * 100)}%
                                        </span>
                                    </div>
                                    <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                                        <div 
                                            className="h-full bg-emerald-500 rounded-full" 
                                            style={{ width: `${(( (stats?.loanStatus || []).find(s => s.status === 'disbursed')?.count || 0) / (stats?.activeLoans || 1)) * 100}%` }}
                                        />
                                    </div>
                                </div>
                                <div>
                                    <div className="flex justify-between text-[10px] font-bold uppercase mb-1.5">
                                        <span className="text-slate-400">Member Activation</span>
                                        <span className="text-sky-400">
                                            {Math.round((( (stats?.memberStatus || []).find(s => s.status === 'active')?.count || 0) / (stats?.totalMembers || 1)) * 100)}%
                                        </span>
                                    </div>
                                    <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                                        <div 
                                            className="h-full bg-sky-500 rounded-full" 
                                            style={{ width: `${(( (stats?.memberStatus || []).find(s => s.status === 'active')?.count || 0) / (stats?.totalMembers || 1)) * 100}%` }}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                        <PieChart size={120} className="absolute -bottom-8 -right-8 text-slate-800 opacity-50 group-hover:rotate-12 transition-transform duration-700" />
                    </div>

                    <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200">
                        <h3 className="font-bold text-slate-900 border-b border-slate-100 pb-4 mb-4 flex items-center justify-between">
                            Operational Alerts
                            <Activity size={16} className="text-rose-500" />
                        </h3>
                        <div className="space-y-4">
                            {(stats?.loanStatus || []).find(s => s.status === 'applied') && (
                                <div className="flex items-start gap-4 p-4 bg-sky-50 rounded-2xl border border-sky-100">
                                    <div className="p-2 bg-white rounded-lg text-sky-500">
                                        <HandCoins size={16} />
                                    </div>
                                    <div>
                                        <p className="text-xs font-bold text-sky-900">Pending Applications</p>
                                        <p className="text-[10px] text-sky-600 mt-1 uppercase font-bold tracking-wider">
                                            {(stats?.loanStatus || []).find(s => s.status === 'applied')?.count} loans awaiting review
                                        </p>
                                    </div>
                                </div>
                            )}
                            {(stats?.memberStatus || []).find(s => s.status === 'pending') && (
                                <div className="flex items-start gap-4 p-4 bg-amber-50 rounded-2xl border border-amber-100">
                                    <div className="p-2 bg-white rounded-lg text-amber-500">
                                        <Users size={16} />
                                    </div>
                                    <div>
                                        <p className="text-xs font-bold text-amber-900">Identity Verification</p>
                                        <p className="text-[10px] text-amber-600 mt-1 uppercase font-bold tracking-wider">
                                            {(stats?.memberStatus || []).find(s => s.status === 'pending')?.count} members pending approval
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
