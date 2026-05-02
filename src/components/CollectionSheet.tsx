import React, { useState, useEffect, useRef } from 'react';
import { Search, Printer, Users, Calendar, FileText, ChevronDown, CheckCircle, Wallet, CreditCard, ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';

export default function CollectionSheet() {
    const [somitis, setSomitis] = useState<{somiti_name: string, member_count: number}[]>([]);
    const [selectedSomiti, setSelectedSomiti] = useState('General');
    const [members, setMembers] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const printRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        fetchSomitis();
    }, []);

    useEffect(() => {
        if (selectedSomiti) {
            fetchMembers();
        }
    }, [selectedSomiti]);

    const fetchSomitis = async () => {
        try {
            const res = await fetch('/api/somitis');
            const data = await res.json();
            setSomitis(data);
            if (data.length > 0 && !selectedSomiti) {
                setSelectedSomiti(data[0].somiti_name);
            }
        } catch (err) {
            console.error(err);
        }
    };

    const fetchMembers = async () => {
        setLoading(true);
        try {
            const res = await fetch(`/api/somitis/${encodeURIComponent(selectedSomiti)}/members`, { cache: 'no-store' });
            const data = await res.json();
            
            // Enrich with installment info
            const enriched = await Promise.all(data.map(async (m: any) => {
                try {
                    const instRes = await fetch(`/api/members/${m.id}/next-installment`, { cache: 'no-store' });
                    if (instRes.ok) {
                        const instData = await instRes.json();
                        return { ...m, next_kisti: instData };
                    }
                    return { ...m, next_kisti: null };
                } catch {
                    return { ...m, next_kisti: null };
                }
            }));
            
            setMembers(enriched);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handlePrint = () => {
        window.print();
    };

    const filteredMembers = members.filter(m => 
        m.name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
        m.membership_no?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const PAGE_SIZE = 30;
    const memberPages = [];
    if (filteredMembers.length === 0 && !loading) {
        memberPages.push([]);
    } else {
        for (let i = 0; i < Math.max(1, filteredMembers.length); i += PAGE_SIZE) {
            memberPages.push(filteredMembers.slice(i, i + PAGE_SIZE));
        }
    }

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            {/* Header / Controls */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm no-print">
                <div className="flex items-center gap-4">
                    <div className="p-3 bg-sky-50 text-sky-600 rounded-2xl">
                        <FileText size={24} />
                    </div>
                    <div>
                        <h1 className="text-xl font-black text-slate-900 tracking-tight">Collection Sheet</h1>
                        <p className="text-xs text-slate-500 font-bold uppercase tracking-widest mt-1">Field Management System</p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    <div className="relative">
                        <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                        <input 
                            type="date"
                            value={date}
                            onChange={(e) => setDate(e.target.value)}
                            className="pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:ring-2 focus:ring-sky-500/20 w-40"
                        />
                    </div>
                    <div className="relative">
                        <Users className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                        <select 
                            value={selectedSomiti}
                            onChange={(e) => setSelectedSomiti(e.target.value)}
                            className="pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:ring-2 focus:ring-sky-500/20 appearance-none min-w-[160px]"
                        >
                            {somitis.map(s => (
                                <option key={s.somiti_name} value={s.somiti_name}>{s.somiti_name}</option>
                            ))}
                        </select>
                        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={14} />
                    </div>
                    <button 
                        onClick={handlePrint}
                        className="flex items-center gap-2 px-6 py-3 bg-slate-900 text-white rounded-2xl text-xs font-bold hover:bg-slate-800 transition-all shadow-md active:scale-95 no-print"
                    >
                        <Printer size={16} />
                        Print Sheet
                    </button>
                </div>
            </div>

            {/* Main Sheet Area */}
            <div id="print-section" className="space-y-8 print:space-y-0">
                {memberPages.map((pageMembers, pageIdx) => (
                    <div key={pageIdx} className="bg-white rounded-[2rem] border border-slate-200 shadow-sm overflow-hidden print:border-none print:shadow-none print:rounded-none print:page-break">
                        <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex flex-col md:flex-row justify-between gap-4 print:p-2 print:gap-2">
                            <div>
                                <div className="flex items-center gap-2 mb-1">
                                    <span className="text-[10px] font-black bg-sky-500 text-white px-2 py-0.5 rounded-lg uppercase tracking-widest">Master Report</span>
                                    {pageIdx > 0 && <span className="text-[10px] font-black bg-slate-200 text-slate-600 px-2 py-0.5 rounded-lg uppercase tracking-widest">Page {pageIdx + 1}</span>}
                                    <span className="text-[10px] font-black bg-slate-900 text-white px-2 py-0.5 rounded-lg uppercase tracking-widest">Confidential</span>
                                </div>
                                <h2 className="text-2xl font-black text-slate-900 tracking-tight leading-none print:text-lg">
                                    Group Collection Sheet
                                </h2>
                                <div className="flex items-center gap-4 mt-2 text-slate-500 font-bold text-[9px] uppercase tracking-widest">
                                    <span className="flex items-center gap-1"><Users size={10} className="text-sky-500" /> Somiti: {selectedSomiti}</span>
                                    <span className="flex items-center gap-1"><Calendar size={10} className="text-sky-500" /> Date: {new Date(date).toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })}</span>
                                </div>
                            </div>
                            <div className="text-right hidden md:block print:block">
                                <div className="inline-block p-2 bg-white border border-slate-200 rounded-2xl shadow-sm text-left min-w-[160px] print:p-1.5 print:min-w-[140px]">
                                    <p className="text-[7px] font-black text-slate-400 uppercase tracking-widest mb-1">Group Totals</p>
                                    <div className="grid grid-cols-2 gap-2">
                                        <div>
                                            <p className="text-[7px] font-bold text-emerald-500 uppercase">Members</p>
                                            <p className="text-sm font-black text-slate-900 print:text-xs">{members.length}</p>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-[7px] font-bold text-rose-500 uppercase">Expected</p>
                                            <p className="text-sm font-black text-slate-900 print:text-xs">
                                                ${members.reduce((acc, m) => acc + (m.next_kisti?.balance_due || 0), 0).toLocaleString()}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="p-0">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse table-fixed">
                                    <thead className="bg-slate-50 text-[8px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">
                                        <tr>
                                            <th className="w-8 px-1 py-1.5 print:py-1 text-center">#</th>
                                            <th className="w-40 px-1 py-1.5 print:py-1">Member / ID</th>
                                            <th className="w-24 px-1 py-1.5 print:py-1">Loan Detail</th>
                                            <th className="w-24 px-1 py-1.5 print:py-1">Balance (S/L)</th>
                                            {['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu'].map(day => (
                                                <th key={day} className="w-14 px-0.5 py-1.5 text-center bg-slate-100/50 print:py-1 print:w-[55px]">{day}</th>
                                            ))}
                                            <th className="w-16 px-0.5 py-1.5 text-center bg-amber-50/30 print:py-1">DPS</th>
                                            <th className="w-16 px-0.5 py-1.5 text-center bg-slate-50 print:py-1">WDR</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {loading ? (
                                            <tr>
                                                <td colSpan={12} className="px-8 py-10 text-center">
                                                    <div className="flex flex-col items-center gap-3">
                                                        <div className="w-8 h-8 border-[3px] border-sky-500 border-t-transparent rounded-full animate-spin" />
                                                        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Loading Ledger Data...</p>
                                                    </div>
                                                </td>
                                            </tr>
                                        ) : pageMembers.length === 0 ? (
                                            <tr>
                                                <td colSpan={12} className="px-8 py-10 text-center text-slate-400 text-sm font-bold uppercase tracking-widest bg-slate-50/30 italic">
                                                    No members found in this Somiti
                                                </td>
                                            </tr>
                                        ) : (
                                            pageMembers.map((member, subIdx) => {
                                                const globalIdx = (pageIdx * PAGE_SIZE) + subIdx;
                                                return (
                                                    <tr key={member.id} className="group hover:bg-slate-50 transition-colors">
                                                        <td className="px-1 py-0 print:py-0 text-[10px] font-black text-slate-300 text-center">
                                                            {(globalIdx + 1).toString().padStart(2, '0')}
                                                        </td>
                                                        <td className="px-1 py-0 print:py-0 overflow-hidden">
                                                            <div className="truncate py-0.5 print:py-0">
                                                                <p className="text-[10px] font-black text-slate-900 uppercase leading-none print:text-[8px] mb-0">{member.name}</p>
                                                                <p className="text-[7px] font-bold text-sky-600 tracking-tighter print:text-[6px]">{member.membership_no}</p>
                                                            </div>
                                                        </td>
                                                        <td className="px-1 py-0 print:py-0">
                                                            <div className="min-w-[60px] py-0.5 print:py-0">
                                                                <p className="text-[10px] font-black text-slate-700 leading-none print:text-[8px]">${(member.active_loan_principal || 0).toLocaleString()}</p>
                                                                {member.active_loan_disbursed_at && (
                                                                    <p className="text-[6px] font-bold text-slate-400 uppercase tracking-tighter print:hidden mt-0">
                                                                        {new Date(member.active_loan_disbursed_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                                                                    </p>
                                                                )}
                                                            </div>
                                                        </td>
                                                        <td className="px-1 py-0 print:py-0">
                                                            <div className="space-y-0 print:space-y-0 py-0.5 print:py-0">
                                                                <div className="flex justify-between items-center gap-0.5">
                                                                    <span className="text-[6px] font-black text-emerald-500 uppercase">S:</span>
                                                                    <span className="text-[9px] font-black text-slate-700 print:text-[8px] leading-none">${(member.savings_balance || 0).toLocaleString()}</span>
                                                                </div>
                                                                <div className="flex justify-between items-center gap-0.5">
                                                                    <span className="text-[6px] font-black text-rose-500 uppercase">L:</span>
                                                                    <span className="text-[9px] font-black text-slate-700 print:text-[8px] leading-none">${(member.outstanding_loan || 0).toLocaleString()}</span>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        {/* Daily Collection Boxes (Sat - Thu) */}
                                                        {['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu'].map((day) => (
                                                            <td key={day} className="px-0.5 py-0 border-l border-slate-100 group-hover:bg-slate-50/50">
                                                                <div className="flex flex-col w-full print:w-[50px] mx-auto border border-slate-400 rounded-none overflow-hidden">
                                                                    <div className="h-8 print:h-7 border-b border-slate-300 relative flex items-center justify-center bg-emerald-50/20">
                                                                        <span className="absolute -top-1 left-0.5 text-[4px] font-black text-emerald-500 uppercase print:scale-75">SAV</span>
                                                                    </div>
                                                                    <div className="h-8 print:h-7 relative flex items-center justify-center bg-rose-50/20">
                                                                        <span className="absolute -top-1 left-0.5 text-[4px] font-black text-rose-500 uppercase tracking-tighter print:scale-75">KIS</span>
                                                                    </div>
                                                                </div>
                                                            </td>
                                                        ))}
                                                        <td className="px-0.5 py-0 border-l border-slate-100">
                                                            <div className="w-full print:w-[50px] h-16 print:h-14 mx-auto border border-slate-400 rounded-none relative bg-amber-50/20">
                                                                <span className="absolute top-0 left-0.5 text-[4px] font-black text-amber-600 uppercase print:scale-75">DPS</span>
                                                            </div>
                                                        </td>
                                                        <td className="px-0.5 py-0 border-l border-slate-100">
                                                            <div className="w-full print:w-[50px] h-16 print:h-14 mx-auto border border-slate-300 rounded-none relative bg-slate-50/50">
                                                                <span className="absolute top-0 left-0.5 text-[4px] font-black text-slate-400 uppercase print:scale-75">WDR</span>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                );
                                            })
                                        )}
                                    </tbody>
                                    <tfoot className="border-t-2 border-slate-200">
                                        <tr className="bg-slate-50/50">
                                            <td colSpan={4} className="px-4 py-1 print:py-0.5 text-right align-middle">
                                                <div className="flex flex-col items-end gap-0">
                                                    <span className="text-[8px] font-black text-slate-900 uppercase tracking-widest print:text-[6px]">Field Totals</span>
                                                </div>
                                            </td>
                                            {['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu'].map((day) => (
                                                <td key={day} className="px-0.5 py-0 border-l border-slate-200 print:w-[55px]">
                                                    <div className="flex flex-col w-full print:w-[50px] mx-auto border border-slate-400 bg-white rounded-none overflow-hidden">
                                                        <div className="h-7 print:h-6 border-b border-slate-300 relative bg-emerald-50/10" />
                                                        <div className="h-7 print:h-6 relative bg-rose-50/10" />
                                                    </div>
                                                </td>
                                            ))}
                                            <td className="px-0.5 py-0 border-l border-slate-200">
                                                <div className="w-full print:w-[50px] h-14 print:h-12 mx-auto border border-slate-400 bg-amber-50/20 rounded-none relative" />
                                            </td>
                                            <td className="px-0.5 py-0 border-l border-slate-200">
                                                <div className="w-full print:w-[50px] h-14 print:h-12 mx-auto border border-slate-400 bg-slate-50 rounded-none relative" />
                                            </td>
                                        </tr>
                                    </tfoot>
                                </table>
                            </div>
                        </div>

                        {/* Posting Summary Box (Printed only on last page or simplified) */}
                        {pageIdx === memberPages.length - 1 && (
                            <div className="hidden print:block p-4 pt-0">
                                <div className="flex justify-end">
                                    <div className="w-64 border-2 border-slate-900 rounded-2xl p-3 bg-white overflow-hidden shadow-sm">
                                        <h4 className="text-[9px] font-black uppercase tracking-widest text-slate-900 mb-2 border-b-2 border-slate-100 pb-1">GRAND TOTAL POSTING</h4>
                                        <div className="space-y-2">
                                            <div className="flex justify-between items-center">
                                                <span className="text-[8px] font-black text-emerald-600 uppercase tracking-widest">Total Savings:</span>
                                                <div className="w-20 h-6 border border-slate-300 bg-slate-50 rounded-lg" />
                                            </div>
                                            <div className="flex justify-between items-center">
                                                <span className="text-[8px] font-black text-rose-600 uppercase tracking-widest">Total Kisti:</span>
                                                <div className="w-20 h-6 border border-slate-300 bg-slate-50 rounded-lg" />
                                            </div>
                                            <div className="flex justify-between items-center pt-1.5 border-t border-slate-200">
                                                <span className="text-[9px] font-black text-slate-900 uppercase tracking-widest">Net Collection:</span>
                                                <div className="w-20 h-7 border-2 border-slate-900 bg-slate-50 rounded-lg" />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Print Footer */}
                        <div className="hidden print:block p-4 border-t-2 border-slate-100 mt-2">
                            <div className="grid grid-cols-3 gap-4 text-center">
                                <div className="pt-1 border-t border-slate-300">
                                    <p className="text-[7px] font-black uppercase tracking-widest text-slate-400">Field Officer</p>
                                </div>
                                <div className="pt-1 border-t border-slate-300">
                                    <p className="text-[7px] font-black uppercase tracking-widest text-slate-400">Team Leader</p>
                                </div>
                                <div className="pt-1 border-t border-slate-300">
                                    <p className="text-[7px] font-black uppercase tracking-widest text-slate-400">Branch Manager</p>
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            <style dangerouslySetInnerHTML={{ __html: `
                @media print {
                    @page {
                        size: landscape;
                        margin: 10mm;
                    }
                    
                    /* Global resets for printing */
                    html, body, #root, .flex.h-screen, main {
                        height: auto !important;
                        overflow: visible !important;
                        background: white !important;
                        margin: 0 !important;
                        padding: 0 !important;
                        width: 100% !important;
                        position: static !important;
                        display: block !important;
                    }

                    .no-print {
                        display: none !important;
                        visibility: hidden !important;
                    }

                    #print-section {
                        display: block !important;
                        width: 100% !important;
                        margin: 0 !important;
                        padding: 0 !important;
                    }

                    .print\\:page-break {
                        page-break-after: always !important;
                        break-after: page !important;
                        display: block !important;
                    }

                    * {
                        -webkit-print-color-adjust: exact !important;
                        print-color-adjust: exact !important;
                        box-shadow: none !important;
                        text-shadow: none !important;
                    }

                    table { 
                        width: 100% !important; 
                        table-layout: fixed !important; 
                        border-collapse: collapse !important;
                    }
                    td, th { border: 1px solid #cbd5e1 !important; }
                }
            `}} />
        </div>
    );
}

// Support X icon if not in lucide-react but it should be
const X = (props: any) => (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
);
