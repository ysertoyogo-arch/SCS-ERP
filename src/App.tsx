import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Wallet, 
  HandCoins, 
  BookText, 
  LayoutDashboard, 
  LogOut,
  ChevronRight,
  TrendingUp,
  CreditCard,
  History,
  FileText
} from 'lucide-react';
import { User, DashboardStats } from './types';
import DashboardView from './components/Dashboard';
import MembersView from './components/Members';
import SavingsView from './components/Savings';
import LoansView from './components/Loans';
import InstallmentsView from './components/Installments';
import AccountingView from './components/Accounting';
import CollectionSheetView from './components/CollectionSheet';
import CollectionHistoryView from './components/CollectionHistory';
import LoginView from './components/Login';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [stats, setStats] = useState<DashboardStats | null>(null);

  useEffect(() => {
    if (user) {
      fetchStats();
    }
  }, [user]);

  const fetchStats = async () => {
    try {
      const res = await fetch('/api/dashboard/stats', { cache: 'no-store' });
      const data = await res.json();
      setStats(data);
    } catch (err) {
      console.error(err);
    }
  };

  if (!user) {
    return <LoginView onLogin={setUser} />;
  }

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard': return <DashboardView stats={stats} />;
      case 'members': return <MembersView onRefresh={fetchStats} />;
      case 'savings': return <SavingsView onRefresh={fetchStats} />;
      case 'loans': return <LoansView onRefresh={fetchStats} />;
      case 'installments': return <InstallmentsView onRefresh={fetchStats} />;
      case 'collection-sheet': return <CollectionSheetView />;
      case 'collection-history': return <CollectionHistoryView />;
      case 'accounting': return <AccountingView />;
      default: return <DashboardView stats={stats} />;
    }
  };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'members', label: 'Members', icon: Users },
    { id: 'savings', label: 'Savings', icon: Wallet },
    { id: 'loans', label: 'Loans', icon: HandCoins },
    { id: 'installments', label: 'Kisti Collection', icon: CreditCard },
    { id: 'collection-sheet', label: 'Collection Sheet', icon: FileText },
    { id: 'collection-history', label: 'Collection History', icon: History },
    { id: 'accounting', label: 'Accounting', icon: BookText },
  ];

  return (
    <div className="flex h-screen bg-slate-100 font-sans text-slate-800">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 shadow-xl flex flex-col no-print">
        <div className="p-6">
          <h1 className="text-xl font-bold text-sky-400 tracking-tight flex items-center gap-2">
            <TrendingUp size={24} />
            TrustMicro NGO
          </h1>
          <p className="text-xs text-slate-500 mt-1 uppercase tracking-widest font-semibold">Dhaka Central Office</p>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-6">
          <div className="space-y-1">
            <p className="px-4 text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] mb-2">Main Menu</p>
            {navItems.slice(0, 7).map(item => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg transition-all duration-200 text-sm ${
                  activeTab === item.id 
                    ? 'bg-slate-800 text-sky-400 font-semibold' 
                    : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
                }`}
              >
                <item.icon size={18} />
                {item.label}
              </button>
            ))}
          </div>

          <div className="space-y-1">
            <p className="px-4 text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] mb-2">Accounting</p>
            {navItems.slice(7).map(item => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg transition-all duration-200 text-sm ${
                  activeTab === item.id 
                    ? 'bg-slate-800 text-sky-400 font-semibold' 
                    : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
                }`}
              >
                <item.icon size={18} />
                {item.label}
              </button>
            ))}
          </div>
        </nav>

        <div className="p-4 border-t border-slate-800">
          <div className="flex items-center gap-3 p-3 bg-slate-800/50 rounded-xl mb-4 text-slate-200">
            <div className="w-9 h-9 rounded-lg bg-sky-500/20 text-sky-400 flex items-center justify-center font-bold">
              {user.name.charAt(0)}
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-semibold truncate leading-none mb-1">{user.name}</p>
              <p className="text-[10px] text-slate-500 uppercase tracking-wider">{user.role.replace('_', ' ')}</p>
            </div>
          </div>
          <button 
            onClick={() => setUser(null)}
            className="w-full flex items-center gap-3 px-4 py-2 text-xs font-semibold text-slate-400 hover:text-red-400 transition-colors"
          >
            <LogOut size={16} />
            Secure Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto print:overflow-visible">
        <header className="h-20 bg-white border-b border-slate-200 px-10 flex items-center justify-between sticky top-0 z-10 no-print">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 capitalize tracking-tight">{activeTab}</h2>
            <p className="text-xs text-slate-500 mt-1">Welcome back, {user.name} | Branch Unit 04</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-slate-600">
              {new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
            </div>
          </div>
        </header>

        <div className="p-10 max-w-7xl mx-auto print:p-0 print:max-w-none print:m-0">
          {renderContent()}
        </div>
      </main>
    </div>
  );
}
