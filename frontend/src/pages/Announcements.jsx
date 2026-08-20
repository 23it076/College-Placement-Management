import React, { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import Card from '../components/Card';
import AnnouncementCard from '../components/AnnouncementCard';
import api from '../services/api';
import toast from 'react-hot-toast';
import { 
    Megaphone, Plus, X, Users, Eye, FileText, CheckCircle, 
    AlertTriangle, ShieldAlert, Sparkles, Filter, Loader2, ArrowRight
} from 'lucide-react';

const BRANCH_OPTIONS = [
    'Computer Science',
    'Information Technology',
    'Electronic Engineering'
];

const Announcements = () => {
    const [user, setUser] = useState(null);
    const [announcements, setAnnouncements] = useState([]);
    const [loading, setLoading] = useState(true);
    
    // Modal state
    const [showModal, setShowModal] = useState(false);
    const [formData, setFormData] = useState({
        title: '',
        content: '',
        priority: 'Medium',
        targetBranches: [],
        targetBatch: '',
        minCgpa: '',
        attachmentUrl: '',
        expiresAt: ''
    });

    // Student filter state
    const [studentFilter, setStudentFilter] = useState('All'); // 'All' | 'Unread' | 'Read'

    useEffect(() => {
        const fetchUserAndAnnouncements = async () => {
            try {
                // Fetch logged-in user profile
                const profileRes = await api.get('/students/profile');
                setUser(profileRes.data);
            } catch (err) {
                // If it fails, fallback to user in localStorage (e.g. admin accounts don't have student profiles)
                const localUser = JSON.parse(localStorage.getItem('user') || '{}');
                setUser(localUser);
            }

            try {
                const announcementsRes = await api.get('/announcements');
                setAnnouncements(announcementsRes.data.data || []);
            } catch (err) {
                toast.error('Failed to load announcements feed');
            } finally {
                setLoading(false);
            }
        };

        fetchUserAndAnnouncements();
    }, []);

    const isStudent = user?.role === 'student';

    // Mark as read callback
    const handleMarkAsRead = async (id) => {
        try {
            const res = await api.put(`/announcements/${id}/read`);
            // Update local announcements list state
            setAnnouncements(prev => prev.map(a => a._id === id ? res.data.data : a));
            toast.success('Announcement marked as read');
        } catch (err) {
            toast.error(err.response?.data?.message || 'Error marking announcement as read');
        }
    };

    // Branch checkbox toggling
    const handleBranchCheckbox = (branch) => {
        setFormData(prev => {
            const current = [...prev.targetBranches];
            if (current.includes(branch)) {
                return { ...prev, targetBranches: current.filter(b => b !== branch) };
            } else {
                return { ...prev, targetBranches: [...current, branch] };
            }
        });
    };

    // Submit handler for creating announcements
    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (!formData.title || !formData.content) {
            toast.error('Please fill out the title and content fields');
            return;
        }

        const payload = {
            ...formData,
            targetBatch: formData.targetBatch ? parseInt(formData.targetBatch) : undefined,
            minCgpa: formData.minCgpa ? parseFloat(formData.minCgpa) : undefined,
            expiresAt: formData.expiresAt ? new Date(formData.expiresAt) : undefined,
        };

        try {
            const res = await api.post('/announcements', payload);
            setAnnouncements(prev => [res.data.data, ...prev]);
            toast.success('Announcement broadcast successfully published!');
            
            // Reset form
            setFormData({
                title: '',
                content: '',
                priority: 'Medium',
                targetBranches: [],
                targetBatch: '',
                minCgpa: '',
                attachmentUrl: '',
                expiresAt: ''
            });
            setShowModal(false);
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to publish announcement');
        }
    };

    // Filter announcements for students
    const getFilteredAnnouncements = () => {
        if (!isStudent) return announcements;

        return announcements.filter(ann => {
            const isRead = ann.readBy?.includes(user?._id);
            if (studentFilter === 'Unread') return !isRead;
            if (studentFilter === 'Read') return isRead;
            return true;
        });
    };

    const displayAnnouncements = getFilteredAnnouncements();

    if (loading) {
        return (
            <div className="min-h-screen bg-slate-950 text-slate-100 pt-24 flex items-center justify-center">
                <Navbar />
                <div className="flex flex-col items-center gap-3">
                    <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
                    <p className="text-slate-400 font-medium">Loading Announcements Feed...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-950 text-slate-100 pt-24 pb-16">
            <Navbar />
            <div className="max-w-7xl mx-auto px-8 space-y-8">
                
                {/* Header section */}
                <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div>
                        <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-indigo-400 via-purple-400 to-emerald-400 bg-clip-text text-transparent flex items-center gap-2">
                            <Megaphone className="text-indigo-400 animate-bounce" />
                            {isStudent ? 'College Broadcast Feed' : 'Announcements Control Center'}
                        </h1>
                        <p className="text-slate-400 mt-1">
                            {isStudent 
                                ? 'Stay updated with urgent notices, placement drives, and official college broadcasts.' 
                                : 'Draft, target, and broadcast announcements to students based on branch, batch, or GPA eligibility.'
                            }
                        </p>
                    </div>

                    {!isStudent && (
                        <button 
                            onClick={() => setShowModal(true)}
                            className="px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm transition-all flex items-center gap-2 shadow-lg shadow-indigo-600/20 active:scale-95 self-start md:self-center"
                        >
                            <Plus size={18} />
                            Publish Broadcast
                        </button>
                    )}
                </header>

                {/* Main Content Area */}
                <div className="space-y-6">
                    
                    {/* Student Tabs / Filters */}
                    {isStudent && (
                        <div className="flex items-center justify-between border-b border-white/5 pb-4">
                            <div className="flex gap-2 bg-slate-900/60 p-1 rounded-xl border border-white/5">
                                {['All', 'Unread', 'Read'].map((filter) => (
                                    <button
                                        key={filter}
                                        onClick={() => setStudentFilter(filter)}
                                        className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${
                                            studentFilter === filter 
                                                ? 'bg-indigo-600 text-white' 
                                                : 'text-slate-400 hover:text-white'
                                        }`}
                                    >
                                        {filter} Broadcasts
                                    </button>
                                ))}
                            </div>

                            <div className="text-xs font-semibold text-slate-500 flex items-center gap-2">
                                <Filter size={14} className="text-slate-400" />
                                <span>Showing {displayAnnouncements.length} matching criteria</span>
                            </div>
                        </div>
                    )}

                    {/* Announcement Cards List Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {displayAnnouncements.map((ann) => (
                            isStudent ? (
                                <AnnouncementCard 
                                    key={ann._id}
                                    announcement={ann}
                                    currentUserId={user?._id}
                                    onMarkAsRead={handleMarkAsRead}
                                    isStudent={true}
                                />
                            ) : (
                                // Admin View (Read count indicators)
                                <Card key={ann._id} className="p-6 bg-slate-900/40 border border-white/5 flex flex-col justify-between hover:border-white/10 transition-all">
                                    <div className="space-y-4">
                                        <div className="flex justify-between items-center">
                                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                                                ann.priority === 'Critical' ? 'bg-red-500/10 text-red-400 border-red-500/20' :
                                                ann.priority === 'High' ? 'bg-orange-500/10 text-orange-400 border-orange-500/20' :
                                                ann.priority === 'Medium' ? 'bg-purple-500/10 text-purple-400 border-purple-500/20' :
                                                'bg-slate-800 text-slate-400 border-slate-700'
                                            }`}>
                                                {ann.priority}
                                            </span>
                                            <span className="text-[10px] text-slate-500 font-semibold">
                                                {new Date(ann.createdAt).toLocaleDateString()}
                                            </span>
                                        </div>

                                        <div className="space-y-1.5">
                                            <h4 className="font-bold text-white text-base leading-snug">{ann.title}</h4>
                                            <p className="text-slate-300 text-xs line-clamp-3 leading-relaxed">{ann.content}</p>
                                        </div>

                                        {/* Targeting list badges */}
                                        <div className="space-y-1.5 pt-2">
                                            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Targeting:</span>
                                            <div className="flex flex-wrap gap-1.5">
                                                {ann.targetBranches?.length > 0 ? (
                                                    ann.targetBranches.map((b, bIdx) => (
                                                        <span key={bIdx} className="px-2 py-0.5 rounded bg-slate-950 text-[10px] text-slate-400 font-medium">
                                                            {b}
                                                        </span>
                                                    ))
                                                ) : (
                                                    <span className="px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 text-[10px] font-bold">Global Branches</span>
                                                )}
                                                {ann.targetBatch && (
                                                    <span className="px-2 py-0.5 rounded bg-purple-500/10 text-purple-400 text-[10px] font-bold">Batch {ann.targetBatch}</span>
                                                )}
                                                {ann.minCgpa && (
                                                    <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 text-[10px] font-bold">GPA {ann.minCgpa}+</span>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Readers Counter */}
                                    <div className="mt-6 pt-4 border-t border-white/5 flex items-center justify-between text-xs text-slate-500">
                                        <span className="flex items-center gap-1.5">
                                            <Users size={14} />
                                            {ann.readBy?.length || 0} read
                                        </span>
                                        {ann.expiresAt && (
                                            <span className="text-slate-600 font-medium">
                                                Expires: {new Date(ann.expiresAt).toLocaleDateString()}
                                            </span>
                                        )}
                                    </div>
                                </Card>
                            )
                        ))}
                    </div>

                    {displayAnnouncements.length === 0 && (
                        <div className="text-center py-20 bg-slate-900/10 border border-dashed border-slate-800 rounded-2xl">
                            <Megaphone className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                            <p className="text-slate-400 font-medium">No announcements found matching the current criteria.</p>
                        </div>
                    )}

                </div>

            </div>

            {/* Admin Creation Modal */}
            {showModal && (
                <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
                    <Card className="w-full max-w-2xl bg-slate-900 border border-white/10 shadow-2xl rounded-2xl overflow-hidden flex flex-col">
                        
                        {/* Modal Header */}
                        <div className="px-6 py-4 border-b border-white/5 flex justify-between items-center">
                            <h2 className="text-xl font-bold text-white flex items-center gap-2">
                                <Megaphone className="text-indigo-400" />
                                Publish College Broadcast
                            </h2>
                            <button 
                                onClick={() => setShowModal(false)}
                                className="text-slate-400 hover:text-white transition p-1"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* Modal Form */}
                        <form onSubmit={handleSubmit} className="p-6 space-y-6 overflow-y-auto max-h-[70vh]">
                            {/* Title & Priority */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                <div className="md:col-span-2 space-y-2">
                                    <label htmlFor="announcement-title" className="text-xs font-bold text-slate-400 uppercase tracking-wide">Broadcast Title *</label>
                                    <input 
                                        type="text" 
                                        id="announcement-title"
                                        placeholder="e.g. TCS Placement Pre-Talk Invitation"
                                        value={formData.title}
                                        onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                                        className="w-full bg-slate-950 border border-white/5 rounded-xl px-4 py-2.5 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label htmlFor="announcement-priority" className="text-xs font-bold text-slate-400 uppercase tracking-wide">Priority / Urgency *</label>
                                    <select 
                                        id="announcement-priority"
                                        value={formData.priority}
                                        onChange={(e) => setFormData(prev => ({ ...prev, priority: e.target.value }))}
                                        className="w-full bg-slate-950 border border-white/5 rounded-xl px-4 py-2.5 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 cursor-pointer"
                                    >
                                        <option value="Low">Low</option>
                                        <option value="Medium">Medium</option>
                                        <option value="High">High</option>
                                        <option value="Critical">Critical</option>
                                    </select>
                                </div>
                            </div>

                            {/* Content */}
                            <div className="space-y-2">
                                <label htmlFor="announcement-content" className="text-xs font-bold text-slate-400 uppercase tracking-wide">Broadcast Content *</label>
                                <textarea 
                                    id="announcement-content"
                                    rows="4"
                                    placeholder="Enter details of the recruitment drive, calendar invites, or general notice..."
                                    value={formData.content}
                                    onChange={(e) => setFormData(prev => ({ ...prev, content: e.target.value }))}
                                    className="w-full bg-slate-950 border border-white/5 rounded-xl px-4 py-2.5 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 leading-relaxed"
                                ></textarea>
                            </div>

                            {/* Target Branches */}
                            <div className="space-y-2">
                                <label className="text-xs font-bold text-slate-400 uppercase tracking-wide block mb-1">Target Branches (Omit for Global Broadcast)</label>
                                <div className="flex flex-wrap gap-4">
                                    {BRANCH_OPTIONS.map((branch) => (
                                        <label key={branch} className="flex items-center gap-2 cursor-pointer text-slate-300 hover:text-white transition">
                                            <input 
                                                type="checkbox" 
                                                checked={formData.targetBranches.includes(branch)}
                                                onChange={() => handleBranchCheckbox(branch)}
                                                className="rounded bg-slate-950 border-white/15 text-indigo-600 focus:ring-0 w-4 h-4 cursor-pointer"
                                            />
                                            <span className="text-xs font-medium">{branch}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>

                            {/* Batch & CGPA Filters */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label htmlFor="announcement-batch" className="text-xs font-bold text-slate-400 uppercase tracking-wide">Target Batch / Graduation Year</label>
                                    <input 
                                        type="number" 
                                        id="announcement-batch"
                                        placeholder="e.g. 2026"
                                        value={formData.targetBatch}
                                        onChange={(e) => setFormData(prev => ({ ...prev, targetBatch: e.target.value }))}
                                        className="w-full bg-slate-950 border border-white/5 rounded-xl px-4 py-2.5 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label htmlFor="announcement-cgpa" className="text-xs font-bold text-slate-400 uppercase tracking-wide">Minimum CGPA Required</label>
                                    <input 
                                        type="number" 
                                        step="0.01"
                                        id="announcement-cgpa"
                                        placeholder="e.g. 8.0"
                                        value={formData.minCgpa}
                                        onChange={(e) => setFormData(prev => ({ ...prev, minCgpa: e.target.value }))}
                                        className="w-full bg-slate-950 border border-white/5 rounded-xl px-4 py-2.5 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                                    />
                                </div>
                            </div>

                            {/* Attachment & Expiry */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label htmlFor="announcement-attachment" className="text-xs font-bold text-slate-400 uppercase tracking-wide">Attachment Reference URL</label>
                                    <input 
                                        type="text" 
                                        id="announcement-attachment"
                                        placeholder="https://drive.google.com/..."
                                        value={formData.attachmentUrl}
                                        onChange={(e) => setFormData(prev => ({ ...prev, attachmentUrl: e.target.value }))}
                                        className="w-full bg-slate-950 border border-white/5 rounded-xl px-4 py-2.5 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label htmlFor="announcement-expiry" className="text-xs font-bold text-slate-400 uppercase tracking-wide">Broadcast Expiry Date</label>
                                    <input 
                                        type="date" 
                                        id="announcement-expiry"
                                        value={formData.expiresAt}
                                        onChange={(e) => setFormData(prev => ({ ...prev, expiresAt: e.target.value }))}
                                        className="w-full bg-slate-950 border border-white/5 rounded-xl px-4 py-2.5 text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 cursor-pointer"
                                    />
                                </div>
                            </div>

                            {/* Actions */}
                            <div className="pt-4 border-t border-white/5 flex justify-end gap-3">
                                <button 
                                    type="button"
                                    onClick={() => setShowModal(false)}
                                    className="px-4 py-2 text-xs font-bold rounded-xl bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700 transition"
                                >
                                    Cancel
                                </button>
                                <button 
                                    type="submit"
                                    id="submit-announcement-btn"
                                    className="px-5 py-2.5 text-xs font-bold rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white transition flex items-center gap-1.5"
                                >
                                    Publish Broadcast
                                    <ArrowRight size={14} />
                                </button>
                            </div>
                        </form>
                    </Card>
                </div>
            )}
        </div>
    );
};

export default Announcements;
