import React, { useState } from 'react';
import { LogIn, Lock, Mail, TrendingUp } from 'lucide-react';
import { User } from '../types';

interface LoginProps {
    onLogin: (user: User) => void;
}

export default function Login({ onLogin }: LoginProps) {
    const [email, setEmail] = useState('admin@microfinance.org');
    const [password, setPassword] = useState('admin123');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const res = await fetch('/api/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });

            if (res.ok) {
                const user = await res.json();
                onLogin(user);
            } else {
                setError('Invalid email or password');
            }
        } catch (err) {
            setError('Failed to connect to server');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 relative overflow-hidden font-sans">
            {/* Background elements */}
            <div className="absolute top-0 right-0 w-96 h-96 bg-sky-500/10 blur-[100px] rounded-full -translate-y-1/2 translate-x-1/2" />
            <div className="absolute bottom-0 left-0 w-96 h-96 bg-indigo-500/10 blur-[100px] rounded-full translate-y-1/2 -translate-x-1/2" />

            <div className="max-w-md w-full relative z-10">
                <div className="text-center mb-10">
                    <div className="inline-flex items-center justify-center p-3 bg-sky-500 rounded-2xl mb-6 shadow-2xl shadow-sky-500/20">
                        <TrendingUp size={36} className="text-white" />
                    </div>
                    <h1 className="text-4xl font-bold text-white tracking-tight leading-none mb-3">TrustMicro</h1>
                    <p className="text-slate-400 font-bold uppercase tracking-[0.25em] text-[10px]">Secure Core Operations</p>
                </div>

                <div className="bg-white p-10 rounded-xl shadow-2xl border border-white/10">
                    {error && (
                        <div className="mb-6 p-4 bg-rose-50 border border-rose-100 text-rose-600 text-xs font-bold rounded-lg flex items-center gap-2 uppercase tracking-wide">
                             <div className="w-1.5 h-1.5 rounded-full bg-rose-600" />
                             {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div>
                            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-2">Access Token (Email)</label>
                            <div className="relative">
                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all outline-none font-semibold text-slate-700 text-sm"
                                    placeholder="admin@microfinance.org"
                                    required
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-2">Security Key (Password)</label>
                            <div className="relative">
                                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
                                <input
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all outline-none font-semibold text-slate-700 text-sm"
                                    placeholder="••••••••"
                                    required
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-slate-900 text-white py-4 rounded-lg font-bold hover:bg-slate-800 transition-all flex items-center justify-center gap-3 shadow-2xl shadow-slate-900/20 disabled:opacity-50 uppercase tracking-[0.2em] text-xs"
                        >
                            {loading ? 'Authenticating...' : (
                                <>
                                    <LogIn size={18} />
                                    Initialize Session
                                </>
                            )}
                        </button>
                    </form>

                    <div className="mt-10 pt-8 border-t border-slate-100 text-center">
                        <p className="text-[10px] text-slate-300 uppercase tracking-[0.3em] font-bold">Encrypted End-to-End</p>
                    </div>
                </div>
                
                <p className="text-center mt-8 text-slate-500 text-xs font-medium">© 2026 MicroFin Global Solutions. Branch Unit 04-DCA.</p>
            </div>
        </div>
    );
}
