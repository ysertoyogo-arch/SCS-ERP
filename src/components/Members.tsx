import React, { useState, useEffect } from 'react';
import { UserPlus, Search, MoreHorizontal, UserCheck, ShieldAlert, X, Users, Camera, UserX, AlertCircle, ChevronDown, CheckSquare, Square } from 'lucide-react';
import { Member } from '../types';

interface MembersProps {
    onRefresh?: () => void;
}

export default function Members({ onRefresh }: MembersProps) {
    const [members, setMembers] = useState<Member[]>([]);
    const [showModal, setShowModal] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    
    const [formData, setFormData] = useState({
        name: '',
        nid: '',
        phone: '',
        address: '',
        guardian_name: '',
        somiti_name: '',
        photo_url: ''
    });

    const [activeMenu, setActiveMenu] = useState<number | null>(null);
    const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
    const [showBulkMenu, setShowBulkMenu] = useState(false);

    useEffect(() => {
        fetchMembers();
    }, []);

    const fetchMembers = async () => {
        const res = await fetch('/api/members');
        const data = await res.json();
        setMembers(data);
    };

    const toggleSelection = (id: number) => {
        const next = new Set(selectedIds);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        setSelectedIds(next);
    };

    const toggleAllSelection = () => {
        if (selectedIds.size === filteredMembers.length) {
            setSelectedIds(new Set());
        } else {
            setSelectedIds(new Set(filteredMembers.map(m => m.id)));
        }
    };

    const handleBulkAction = async (status: string) => {
        setLoading(true);
        try {
            const promises = Array.from(selectedIds).map(id => 
                fetch(`/api/members/${id}/status`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ status })
                })
            );
            await Promise.all(promises);
            fetchMembers();
            if (onRefresh) onRefresh();
            setSelectedIds(new Set());
            setShowBulkMenu(false);
        } catch (err) {
            console.error(err);
            setError('Failed to perform bulk action');
        } finally {
            setLoading(false);
        }
    };

    const filteredMembers = members.filter(member => {
        const matchesSearch = 
            member.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            member.membership_no.toLowerCase().includes(searchTerm.toLowerCase()) ||
            member.nid.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (member.somiti_name || '').toLowerCase().includes(searchTerm.toLowerCase());
        
        const matchesStatus = statusFilter === 'all' || member.status === statusFilter;
        
        return matchesSearch && matchesStatus;
    });

    const updateMemberStatus = async (id: number, newStatus: string) => {
        try {
            const res = await fetch(`/api/members/${id}/status`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: newStatus })
            });
            if (res.ok) {
                fetchMembers();
                if (onRefresh) onRefresh();
                setActiveMenu(null);
            }
        } catch (err) {
            console.error(err);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            const res = await fetch('/api/members', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });
            if (res.ok) {
                setShowModal(false);
                setFormData({ name: '', nid: '', phone: '', address: '', guardian_name: '', somiti_name: '', photo_url: '' });
                fetchMembers();
                if (onRefresh) onRefresh();
            } else {
                const data = await res.json();
                setError(data.error || 'Failed to enroll member');
            }
        } catch (err) {
            console.error(err);
            setError('Connection failed. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Access Directory</h1>
                    <p className="text-slate-500 text-sm">Reviewing 12 active clusters in Dhaka Central</p>
                </div>
                <button 
                    onClick={() => setShowModal(true)}
                    className="flex items-center gap-2 bg-sky-500 text-white px-5 py-2.5 rounded-xl font-bold hover:bg-sky-600 transition-all shadow-lg shadow-sky-100"
                >
                    <UserPlus size={18} />
                    Enroll New Member
                </button>
            </div>

            {/* Content Control */}
            <div className="flex flex-wrap gap-4 p-4 bg-white rounded-xl shadow-sm border border-slate-200 items-center">
                <div className="relative flex-1 min-w-[240px]">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                    <input 
                        type="text" 
                        placeholder="Filter by name, ID or NID..."
                        className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-sky-500 outline-none transition-all"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                
                {/* Bulk Actions Dropdown */}
                <div className="relative">
                    <button 
                        onClick={() => setShowBulkMenu(!showBulkMenu)}
                        disabled={selectedIds.size === 0}
                        className={`flex items-center gap-2 pl-4 pr-3 py-2.5 border rounded-lg text-sm font-bold transition-all ${
                            selectedIds.size > 0 
                            ? 'bg-sky-50 border-sky-200 text-sky-700 hover:bg-sky-100' 
                            : 'bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed'
                        }`}
                    >
                        Bulk Actions
                        <span className={`inline-flex items-center justify-center w-5 h-5 rounded-full text-[10px] ${
                            selectedIds.size > 0 ? 'bg-sky-500 text-white' : 'bg-slate-200 text-slate-500'
                        }`}>
                            {selectedIds.size}
                        </span>
                        <ChevronDown size={14} />
                    </button>

                    {showBulkMenu && selectedIds.size > 0 && (
                        <>
                            <div className="fixed inset-0 z-10" onClick={() => setShowBulkMenu(false)}></div>
                            <div className="absolute left-0 mt-2 w-48 rounded-xl shadow-xl bg-white ring-1 ring-black ring-opacity-5 z-20 overflow-hidden border border-slate-100">
                                <div className="py-1">
                                    <button 
                                        onClick={() => handleBulkAction('cancelled')}
                                        className="flex items-center gap-2 w-full px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors"
                                    >
                                        <ShieldAlert size={14} />
                                        Deactivate Selected
                                    </button>
                                    <button 
                                        onClick={() => handleBulkAction('cancelled')}
                                        className="flex items-center gap-2 w-full px-4 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 transition-colors"
                                    >
                                        <X size={14} />
                                        Cancel Selected
                                    </button>
                                </div>
                            </div>
                        </>
                    )}
                </div>

                <div className="flex items-center gap-3">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest hidden sm:block">Status Filter</label>
                    <select 
                        className="pl-4 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-slate-700 focus:ring-2 focus:ring-sky-500 outline-none transition-all appearance-none cursor-pointer"
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                    >
                        <option value="all">All Members</option>
                        <option value="active">Active Only</option>
                        <option value="pending">Pending Review</option>
                        <option value="rejected">Rejected</option>
                        <option value="cancelled">Cancelled</option>
                    </select>
                </div>
            </div>

            {/* List Container */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <table className="w-full text-left">
                    <thead className="bg-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-[0.15em]">
                        <tr>
                            <th className="pl-6 py-4 w-10">
                                <button 
                                    onClick={toggleAllSelection}
                                    className="p-1 hover:bg-slate-200 rounded transition-colors text-slate-400 hover:text-sky-500"
                                >
                                    {selectedIds.size === filteredMembers.length && filteredMembers.length > 0 ? (
                                        <CheckSquare size={18} className="text-sky-500" />
                                    ) : (
                                        <Square size={18} />
                                    )}
                                </button>
                            </th>
                            <th className="px-6 py-4">Verification Info</th>
                            <th className="px-6 py-4">Identification</th>
                            <th className="px-6 py-4">Somiti Info</th>
                            <th className="px-6 py-4">System Status</th>
                            <th className="px-6 py-4">Registry Date</th>
                            <th className="px-6 py-4 text-right">Reference</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {filteredMembers.map(member => (
                            <tr key={member.id} className={`hover:bg-slate-50/50 transition-colors ${selectedIds.has(member.id) ? 'bg-sky-50/30' : ''}`}>
                                <td className="pl-6 py-4">
                                    <button 
                                        onClick={() => toggleSelection(member.id)}
                                        className={`p-1 rounded transition-colors ${
                                            selectedIds.has(member.id) 
                                            ? 'text-sky-500 hover:bg-sky-100/50' 
                                            : 'text-slate-300 hover:text-slate-400 hover:bg-slate-100'
                                        }`}
                                    >
                                        {selectedIds.has(member.id) ? (
                                            <CheckSquare size={18} />
                                        ) : (
                                            <Square size={18} />
                                        )}
                                    </button>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="flex items-center gap-3">
                                        {member.photo_url ? (
                                            <img 
                                                src={member.photo_url} 
                                                alt={member.name} 
                                                className="w-9 h-9 rounded-lg object-cover border border-slate-200"
                                            />
                                        ) : (
                                            <div className="w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600 font-bold text-xs border border-slate-200">
                                                {member.name.charAt(0)}
                                            </div>
                                        )}
                                        <div>
                                            <p className="font-bold text-slate-900 text-sm">{member.name}</p>
                                            <p className="text-[10px] text-sky-600 font-bold tracking-wider uppercase">{member.membership_no}</p>
                                        </div>
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    <p className="text-xs font-bold text-slate-700">{member.nid}</p>
                                    <p className="text-[10px] text-slate-500 font-medium">CONTACT: {member.phone}</p>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="flex items-center gap-1.5">
                                        <div className="w-1.5 h-1.5 rounded-full bg-sky-500" />
                                        <p className="text-xs font-bold text-slate-900">{member.somiti_name || 'General'}</p>
                                    </div>
                                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Group</p>
                                </td>
                                <td className="px-6 py-4">
                                    <span className={`px-2 py-1 text-[10px] font-bold rounded uppercase tracking-wide ${
                                        member.status === 'active' ? 'bg-emerald-50 text-emerald-600' :
                                        member.status === 'pending' ? 'bg-amber-50 text-amber-600' :
                                        'bg-rose-50 text-rose-600'
                                    }`}>
                                        {member.status}
                                    </span>
                                </td>
                                <td className="px-6 py-4 text-[11px] font-semibold text-slate-400">
                                    {new Date(member.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).toUpperCase()}
                                </td>
                                <td className="px-6 py-4 text-right">
                                    <div className="relative inline-block text-left">
                                        <button 
                                            onClick={() => setActiveMenu(activeMenu === member.id ? null : member.id)}
                                            className="text-slate-400 hover:text-slate-600 p-1.5 hover:bg-slate-100 rounded-lg transition-colors"
                                        >
                                            <MoreHorizontal size={18} />
                                        </button>
                                        {activeMenu === member.id && (
                                            <>
                                                <div className="fixed inset-0 z-10" onClick={() => setActiveMenu(null)}></div>
                                                <div className="absolute right-0 mt-2 w-48 rounded-xl shadow-xl bg-white ring-1 ring-black ring-opacity-5 z-20 overflow-hidden border border-slate-100">
                                                    <div className="py-1">
                                                        {member.status === 'pending' && (
                                                            <>
                                                                <button 
                                                                    onClick={() => updateMemberStatus(member.id, 'active')}
                                                                    className="flex items-center gap-2 w-full px-4 py-2 text-xs font-bold text-emerald-600 hover:bg-emerald-50 transition-colors"
                                                                >
                                                                    <UserCheck size={14} />
                                                                    Approve & Activate
                                                                </button>
                                                                <button 
                                                                    onClick={() => updateMemberStatus(member.id, 'rejected')}
                                                                    className="flex items-center gap-2 w-full px-4 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 transition-colors"
                                                                >
                                                                    <UserX size={14} />
                                                                    Reject Application
                                                                </button>
                                                            </>
                                                        )}
                                                        {member.status === 'active' && (
                                                            <>
                                                                <button 
                                                                    onClick={() => updateMemberStatus(member.id, 'cancelled')}
                                                                    className="flex items-center gap-2 w-full px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors"
                                                                >
                                                                    <ShieldAlert size={14} />
                                                                    Deactivate Account
                                                                </button>
                                                                <button 
                                                                    onClick={() => updateMemberStatus(member.id, 'rejected')}
                                                                    className="flex items-center gap-2 w-full px-4 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 transition-colors"
                                                                >
                                                                    <UserX size={14} />
                                                                    Reject Membership
                                                                </button>
                                                            </>
                                                        )}
                                                        {(member.status === 'cancelled' || member.status === 'rejected') && (
                                                            <button 
                                                                onClick={() => updateMemberStatus(member.id, 'active')}
                                                                className="flex items-center gap-2 w-full px-4 py-2 text-xs font-bold text-emerald-600 hover:bg-emerald-50 transition-colors"
                                                            >
                                                                <UserCheck size={14} />
                                                                Reactivate Member
                              </button>
                                                        )}
                                                    </div>
                                                </div>
                                            </>
                                        )}
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {filteredMembers.length === 0 && (
                    <div className="p-20 text-center">
                        <div className="inline-flex p-4 bg-gray-50 rounded-full mb-4">
                            <Users size={40} className="text-gray-300" />
                        </div>
                        <h3 className="text-lg font-bold text-gray-900">No members found</h3>
                        <p className="text-gray-500 max-w-xs mx-auto mt-2">
                            {searchTerm || statusFilter !== 'all' 
                                ? "No results match your current filter criteria." 
                                : "Get started by adding your first organization member to the system."}
                        </p>
                    </div>
                )}
            </div>

            {/* Add Member Modal */}
            {showModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm" onClick={() => setShowModal(false)} />
                    <div className="relative bg-white w-full max-w-2xl rounded-xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 border border-slate-200">
                        <div className="p-8 border-b border-slate-100 flex items-center justify-between bg-slate-900 text-white">
                            <div>
                                <h3 className="text-xl font-bold tracking-tight">New Member Application</h3>
                                <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mt-1">Beneficiary Onboarding</p>
                            </div>
                            <button onClick={() => setShowModal(false)} className="p-2 hover:bg-white/10 rounded-lg transition-colors">
                                <X size={20} />
                            </button>
                        </div>
                        
                        <form onSubmit={handleSubmit} className="p-8 space-y-6">
                            {error && (
                                <div className="p-4 bg-rose-50 border border-rose-100 text-rose-600 text-xs font-bold rounded-lg flex items-center gap-2 uppercase tracking-wide">
                                    <ShieldAlert size={16} />
                                    {error}
                                </div>
                            )}

                            {/* Photo Upload Section */}
                            <div className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-slate-200 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors group relative cursor-pointer">
                                {formData.photo_url ? (
                                    <div className="relative">
                                        <img src={formData.photo_url} alt="Preview" className="w-24 h-24 rounded-xl object-cover border-2 border-white shadow-md" />
                                        <button 
                                            type="button"
                                            onClick={(e) => { e.stopPropagation(); setFormData({...formData, photo_url: ''}); }}
                                            className="absolute -top-2 -right-2 p-1 bg-rose-500 text-white rounded-full hover:bg-rose-600 shadow-md"
                                        >
                                            <X size={12} />
                                        </button>
                                    </div>
                                ) : (
                                    <div className="flex flex-col items-center">
                                        <div className="p-3 bg-white rounded-full shadow-sm text-slate-400 group-hover:text-sky-500 transition-colors mb-2">
                                            <Camera size={24} />
                                        </div>
                                        <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Upload Profile Photo</p>
                                        <p className="text-[10px] text-slate-400 mt-1 text-center">Drag and drop or click to select image</p>
                                    </div>
                                )}
                                <input 
                                    type="file" 
                                    accept="image/*"
                                    className="absolute inset-0 opacity-0 cursor-pointer"
                                    onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (file) {
                                            const reader = new FileReader();
                                            reader.onloadend = () => {
                                                setFormData({...formData, photo_url: reader.result as string});
                                            };
                                            reader.readAsDataURL(file);
                                        }
                                    }}
                                />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">Full Legal Name</label>
                                    <input 
                                        type="text" 
                                        required
                                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-sky-500 transition-all text-sm font-bold text-slate-700"
                                        value={formData.name}
                                        onChange={e => setFormData({...formData, name: e.target.value})}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">Somiti / Group Name</label>
                                    <input 
                                        type="text" 
                                        required
                                        list="somiti-list"
                                        placeholder="e.g. Lotus Somiti"
                                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-sky-500 transition-all text-sm font-bold text-slate-700"
                                        value={formData.somiti_name}
                                        onChange={e => setFormData({...formData, somiti_name: e.target.value})}
                                    />
                                    <datalist id="somiti-list">
                                        {Array.from(new Set(members.map(m => m.somiti_name).filter(Boolean))).map(s => (
                                            <option key={s} value={s} />
                                        ))}
                                    </datalist>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">National Identity (NID)</label>
                                    <input 
                                        type="text" 
                                        required
                                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-sky-500 transition-all text-sm font-bold text-slate-700"
                                        value={formData.nid}
                                        onChange={e => setFormData({...formData, nid: e.target.value})}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">Primary Contact</label>
                                    <input 
                                        type="tel" 
                                        required
                                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-sky-500 transition-all text-sm font-bold text-slate-700"
                                        value={formData.phone}
                                        onChange={e => setFormData({...formData, phone: e.target.value})}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">Guardian / Next of Kin</label>
                                    <input 
                                        type="text" 
                                        required
                                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-sky-500 transition-all text-sm font-bold text-slate-700"
                                        value={formData.guardian_name}
                                        onChange={e => setFormData({...formData, guardian_name: e.target.value})}
                                    />
                                </div>
                                <div className="md:col-span-2 space-y-2">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">Residential Address</label>
                                    <textarea 
                                        required
                                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-sky-500 transition-all min-h-[100px] text-sm font-bold text-slate-700"
                                        value={formData.address}
                                        onChange={e => setFormData({...formData, address: e.target.value})}
                                    />
                                </div>
                            </div>

                            <div className="flex gap-4 pt-4">
                                <button 
                                    type="button"
                                    onClick={() => setShowModal(false)}
                                    className="flex-1 py-4 bg-slate-50 text-slate-600 font-bold rounded-lg hover:bg-slate-100 transition-all uppercase tracking-[0.2em] text-[10px] border border-slate-200"
                                >
                                    Cancel
                                </button>
                                <button 
                                    type="submit"
                                    disabled={loading}
                                    className="flex-[2] py-4 bg-sky-500 text-white font-bold rounded-lg hover:bg-sky-600 transition-all shadow-xl shadow-sky-100 disabled:opacity-50 uppercase tracking-[0.2em] text-xs"
                                >
                                    {loading ? 'Processing Registry...' : 'Complete Registration'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
