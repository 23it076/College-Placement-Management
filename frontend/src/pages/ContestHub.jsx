import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { 
    Trophy, Calendar, Clock, Award, Users, ChevronRight, 
    Zap, Plus, CheckCircle, ShieldAlert, Sparkles, Filter 
} from 'lucide-react';

const ContestHub = () => {
    const navigate = useNavigate();
    const { user } = useAuth();

    const [contests, setContests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filterStatus, setFilterStatus] = useState('ALL'); // 'ALL' | 'ACTIVE' | 'UPCOMING' | 'COMPLETED'
    
    // Create Contest Modal State for Admin
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [availableQuestions, setAvailableQuestions] = useState([]);
    const [newContest, setNewContest] = useState({
        title: '',
        description: '',
        durationMinutes: 30,
        startTime: '',
        endTime: '',
        questionIds: [],
        negativeMarkingRate: 0.25,
        minCgpa: 0,
        maxBacklogs: 10,
        isPublished: true
    });

    const getToken = () => localStorage.getItem('token') || (JSON.parse(localStorage.getItem('user') || '{}')?.token);

    const fetchContests = async () => {
        try {
            setLoading(true);
            const token = getToken();
            const { data } = await axios.get('/api/contests', {
                headers: { Authorization: `Bearer ${token}` }
            });
            setContests(data);
        } catch (error) {
            console.error('Error fetching contests:', error);
            toast.error(error.response?.data?.message || 'Failed to load contests');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchContests();
    }, []);

    // Fetch questions for admin contest creation
    const fetchQuestions = async () => {
        if (user?.role !== 'admin' && user?.role !== 'superadmin') return;
        try {
            const token = getToken();
            const { data } = await axios.get('/api/questions', {
                headers: { Authorization: `Bearer ${token}` }
            });
            const qList = data?.data || data?.questions || (Array.isArray(data) ? data : []);
            setAvailableQuestions(qList);
        } catch (err) {
            console.error('Error fetching questions for contest creation:', err);
        }
    };


    const handleOpenCreateModal = () => {
        fetchQuestions();
        setShowCreateModal(true);
    };

    const handleCreateContest = async (e) => {
        e.preventDefault();
        try {
            setIsSubmitting(true);
            const token = getToken();

            await axios.post('/api/contests', {
                title: newContest.title,
                description: newContest.description,
                durationMinutes: Number(newContest.durationMinutes),
                startTime: newContest.startTime,
                endTime: newContest.endTime,
                questionIds: newContest.questionIds,
                negativeMarkingRate: Number(newContest.negativeMarkingRate),
                eligibility: {
                    minCgpa: Number(newContest.minCgpa),
                    maxBacklogs: Number(newContest.maxBacklogs)
                },
                isPublished: newContest.isPublished
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });

            toast.success('Contest created successfully!');
            setShowCreateModal(false);
            fetchContests();
        } catch (error) {
            console.error('Create Contest Error:', error);
            toast.error(error.response?.data?.message || 'Failed to create contest');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleJoinContest = async (contestId) => {
        try {
            const token = getToken();
            const { data } = await axios.post(`/api/contests/${contestId}/join`, {}, {
                headers: { Authorization: `Bearer ${token}` }
            });
            // Redirect student to active exam assessment runner
            navigate(`/assessments/${contestId}/take`);
        } catch (error) {
            console.error('Join Contest Error:', error);
            toast.error(error.response?.data?.message || 'Failed to join contest');
        }
    };

    const filteredContests = contests.filter(c => {
        if (filterStatus === 'ALL') return true;
        return c.status === filterStatus;
    });

    const formatDateTime = (dateStr) => {
        if (!dateStr) return 'N/A';
        return new Date(dateStr).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' });
    };

    return (
        <div className="min-h-screen bg-slate-950 text-slate-100">
            <Navbar />

            <main className="pt-24 p-4 sm:p-8 max-w-7xl mx-auto space-y-8">
                {/* Header Banner */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-slate-900/60 backdrop-blur-xl border border-white/10 p-6 sm:p-8 rounded-3xl shadow-2xl">
                    <div className="space-y-2">
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-semibold">
                            <Trophy size={14} />
                            <span>Competitive Arena & Campus Leaderboards</span>
                        </div>
                        <h1 className="text-3xl font-extrabold text-white tracking-tight">Competitive Aptitude Contests</h1>
                        <p className="text-sm text-slate-400 max-w-2xl">
                            Compete head-to-head with peers in timed aptitude challenges. Earn top campus ranks based on speed and accuracy.
                        </p>
                    </div>

                    <div className="flex items-center gap-3">
                        {(user?.role === 'admin' || user?.role === 'superadmin') && (
                            <button
                                onClick={handleOpenCreateModal}
                                className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-5 py-3 rounded-xl transition flex items-center gap-2 shadow-lg shadow-indigo-600/30"
                            >
                                <Plus size={16} />
                                <span>Create Contest</span>
                            </button>
                        )}
                    </div>
                </div>

                {/* Filter Status Tabs */}
                <div className="flex items-center justify-between gap-4 border-b border-slate-800 pb-4">
                    <div className="flex bg-slate-950/80 p-1.5 rounded-2xl border border-slate-800">
                        {['ALL', 'ACTIVE', 'UPCOMING', 'COMPLETED'].map(status => (
                            <button
                                key={status}
                                onClick={() => setFilterStatus(status)}
                                className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                                    filterStatus === status
                                        ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                                        : 'text-slate-400 hover:text-slate-200'
                                }`}
                            >
                                {status.charAt(0) + status.slice(1).toLowerCase()}
                            </button>
                        ))}
                    </div>

                    <span className="text-xs text-slate-400 font-mono hidden sm:block">
                        Showing {filteredContests.length} Contest(s)
                    </span>
                </div>

                {/* Contests Grid */}
                {loading ? (
                    <div className="flex items-center justify-center py-20">
                        <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                    </div>
                ) : filteredContests.length === 0 ? (
                    <div className="bg-slate-900/40 border border-white/5 p-12 rounded-3xl text-center text-slate-500 space-y-3">
                        <Trophy size={36} className="mx-auto text-slate-600" />
                        <p className="text-sm font-medium">No contests found for the selected status filter.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {filteredContests.map(contest => {
                            const isActive = contest.status === 'ACTIVE';
                            const isUpcoming = contest.status === 'UPCOMING';
                            const isCompleted = contest.status === 'COMPLETED';

                            return (
                                <div
                                    key={contest._id}
                                    className={`bg-slate-900/60 backdrop-blur-xl border transition-all rounded-3xl p-6 flex flex-col justify-between space-y-5 relative overflow-hidden ${
                                        isActive
                                            ? 'border-emerald-500/50 shadow-xl shadow-emerald-500/10'
                                            : 'border-white/10 hover:border-slate-700'
                                    }`}
                                >
                                    {/* Header Badge */}
                                    <div className="flex items-center justify-between">
                                        <span className={`px-3 py-1 rounded-full text-[11px] font-bold border flex items-center gap-1.5 ${
                                            isActive
                                                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 animate-pulse'
                                                : isUpcoming
                                                ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                                                : 'bg-slate-800 border-slate-700 text-slate-400'
                                        }`}>
                                            <Zap size={12} />
                                            {contest.status}
                                        </span>

                                        <span className="text-xs text-slate-400 font-mono">
                                            {contest.questionCount} Questions
                                        </span>
                                    </div>

                                    {/* Content */}
                                    <div className="space-y-2">
                                        <h3 className="text-lg font-bold text-white leading-tight">
                                            {contest.title}
                                        </h3>
                                        <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                                            {contest.description || 'College competitive aptitude challenge'}
                                        </p>
                                    </div>

                                    {/* Contest Specs */}
                                    <div className="bg-slate-950/60 border border-slate-800/80 rounded-2xl p-3.5 grid grid-cols-2 gap-2 text-xs">
                                        <div>
                                            <span className="text-[10px] text-slate-400 uppercase font-semibold block">Duration</span>
                                            <span className="font-bold text-slate-200">{contest.durationMinutes} Mins</span>
                                        </div>
                                        <div>
                                            <span className="text-[10px] text-slate-400 uppercase font-semibold block">Total Marks</span>
                                            <span className="font-bold text-indigo-400">{contest.totalMarks} Marks</span>
                                        </div>
                                        <div className="col-span-2 border-t border-slate-800/80 pt-2 mt-1 flex items-center justify-between text-[11px] text-slate-400">
                                            <span>Starts: {formatDateTime(contest.startTime)}</span>
                                        </div>
                                    </div>

                                    {/* Footer Buttons */}
                                    <div className="flex items-center gap-3 pt-1">
                                        {isActive && (
                                            <button
                                                onClick={() => handleJoinContest(contest._id)}
                                                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-3 rounded-xl transition shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2"
                                            >
                                                <span>Enter Contest Arena</span>
                                                <ChevronRight size={16} />
                                            </button>
                                        )}

                                        {isUpcoming && (
                                            <button
                                                disabled
                                                className="w-full bg-slate-800 text-slate-400 text-xs font-semibold py-3 rounded-xl cursor-not-allowed border border-slate-700"
                                            >
                                                Starts {formatDateTime(contest.startTime)}
                                            </button>
                                        )}

                                        {isCompleted && (
                                            <button
                                                onClick={() => navigate(`/contests/${contest._id}/leaderboard`)}
                                                className="w-full bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 text-xs font-bold py-3 rounded-xl border border-indigo-500/30 transition flex items-center justify-center gap-2"
                                            >
                                                <Trophy size={14} />
                                                <span>View Leaderboard</span>
                                            </button>
                                        )}

                                        {isActive && (
                                            <button
                                                onClick={() => navigate(`/contests/${contest._id}/leaderboard`)}
                                                className="p-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition"
                                                title="View Live Leaderboard"
                                            >
                                                <Trophy size={16} />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </main>

            {/* Admin Create Contest Modal */}
            {showCreateModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
                    <div className="bg-slate-900 border border-white/10 rounded-3xl p-6 sm:p-8 max-w-2xl w-full space-y-6 shadow-2xl max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                            <h2 className="text-xl font-bold text-white">Create Aptitude Contest</h2>
                            <button onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-white">✕</button>
                        </div>

                        <form onSubmit={handleCreateContest} className="space-y-4 text-xs">
                            <div>
                                <label className="block font-semibold text-slate-300 mb-1">Contest Title *</label>
                                <input
                                    type="text"
                                    required
                                    value={newContest.title}
                                    onChange={e => setNewContest({ ...newContest, title: e.target.value })}
                                    placeholder="e.g. National Aptitude Premier League 2026"
                                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-white focus:outline-none focus:border-indigo-500"
                                />
                            </div>

                            <div>
                                <label className="block font-semibold text-slate-300 mb-1">Description</label>
                                <textarea
                                    value={newContest.description}
                                    onChange={e => setNewContest({ ...newContest, description: e.target.value })}
                                    placeholder="Describe contest rules and scoring..."
                                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-white focus:outline-none focus:border-indigo-500 h-20"
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block font-semibold text-slate-300 mb-1">Start Date & Time *</label>
                                    <input
                                        type="datetime-local"
                                        required
                                        value={newContest.startTime}
                                        onChange={e => setNewContest({ ...newContest, startTime: e.target.value })}
                                        className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-white focus:outline-none focus:border-indigo-500"
                                    />
                                </div>
                                <div>
                                    <label className="block font-semibold text-slate-300 mb-1">End Date & Time *</label>
                                    <input
                                        type="datetime-local"
                                        required
                                        value={newContest.endTime}
                                        onChange={e => setNewContest({ ...newContest, endTime: e.target.value })}
                                        className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-white focus:outline-none focus:border-indigo-500"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block font-semibold text-slate-300 mb-1">Duration (Minutes) *</label>
                                    <input
                                        type="number"
                                        required
                                        min="1"
                                        value={newContest.durationMinutes}
                                        onChange={e => setNewContest({ ...newContest, durationMinutes: e.target.value })}
                                        className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-white focus:outline-none focus:border-indigo-500"
                                    />
                                </div>
                                <div>
                                    <label className="block font-semibold text-slate-300 mb-1">Negative Marking Rate (0 to 1)</label>
                                    <input
                                        type="number"
                                        step="0.05"
                                        min="0"
                                        max="1"
                                        value={newContest.negativeMarkingRate}
                                        onChange={e => setNewContest({ ...newContest, negativeMarkingRate: e.target.value })}
                                        className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-white focus:outline-none focus:border-indigo-500"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block font-semibold text-slate-300 mb-1">Select Questions for Contest</label>
                                <div className="max-h-36 overflow-y-auto bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2">
                                    {availableQuestions.map(q => {
                                        const isChecked = newContest.questionIds.includes(q._id);
                                        return (
                                            <label key={q._id} className="flex items-center gap-3 cursor-pointer text-slate-300 hover:text-white">
                                                <input
                                                    type="checkbox"
                                                    checked={isChecked}
                                                    onChange={() => {
                                                        const current = [...newContest.questionIds];
                                                        const idx = current.indexOf(q._id);
                                                        if (idx > -1) current.splice(idx, 1);
                                                        else current.push(q._id);
                                                        setNewContest({ ...newContest, questionIds: current });
                                                    }}
                                                    className="rounded border-slate-700 bg-slate-900"
                                                />
                                                <span className="truncate">[{q.topic}] {q.questionText} ({q.marks} Mark)</span>
                                            </label>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                                <button
                                    type="button"
                                    onClick={() => setShowCreateModal(false)}
                                    className="bg-slate-800 text-slate-300 text-xs px-4 py-2.5 rounded-xl"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-5 py-2.5 rounded-xl shadow-lg shadow-indigo-600/30"
                                >
                                    {isSubmitting ? 'Creating...' : 'Publish Contest'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ContestHub;
