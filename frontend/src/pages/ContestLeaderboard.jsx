import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import Navbar from '../components/Navbar';
import { 
    Trophy, Award, Crown, Medal, Clock, ShieldCheck, 
    ArrowLeft, RefreshCw, Filter, Search, Zap 
} from 'lucide-react';

const ContestLeaderboard = () => {
    const { id: contestId } = useParams();
    const navigate = useNavigate();

    const [leaderboardData, setLeaderboardData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [selectedDept, setSelectedDept] = useState('All');
    const [searchTerm, setSearchTerm] = useState('');

    const fetchLeaderboard = async () => {
        try {
            setLoading(true);
            const token = localStorage.getItem('token') || (JSON.parse(localStorage.getItem('user') || '{}')?.token);
            const { data } = await axios.get(`/api/contests/${contestId}/leaderboard`, {
                params: { department: selectedDept },
                headers: { Authorization: `Bearer ${token}` }
            });
            setLeaderboardData(data);
        } catch (error) {
            console.error('Error fetching leaderboard:', error);
            toast.error(error.response?.data?.message || 'Failed to load leaderboard');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchLeaderboard();
    }, [contestId, selectedDept]);

    const formatTime = (secs) => {
        const mins = Math.floor(secs / 60);
        const remSecs = secs % 60;
        return `${mins}m ${remSecs < 10 ? '0' : ''}${remSecs}s`;
    };

    const contest = leaderboardData?.contest || {};
    const leaderboard = leaderboardData?.leaderboard || [];

    const filteredLeaderboard = leaderboard.filter(item => {
        const nameMatch = item.name.toLowerCase().includes(searchTerm.toLowerCase());
        const deptMatch = item.department.toLowerCase().includes(searchTerm.toLowerCase());
        return nameMatch || deptMatch;
    });

    const top1 = leaderboard[0];
    const top2 = leaderboard[1];
    const top3 = leaderboard[2];

    const departments = ['All', 'Computer Science', 'Information Technology', 'Electronics', 'Mechanical', 'Civil', 'Administration'];

    return (
        <div className="min-h-screen bg-slate-950 text-slate-100">
            <Navbar />

            <main className="pt-24 p-4 sm:p-8 max-w-7xl mx-auto space-y-8">
                {/* Header Navigation */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
                    <div>
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-semibold">
                            <Trophy size={14} />
                            <span>Contest Leaderboard • {contest.status || 'ACTIVE'}</span>
                        </div>
                        <h1 className="text-2xl font-bold text-white mt-1">{contest.title || 'Contest Leaderboard'}</h1>
                        <p className="text-xs text-slate-400 mt-0.5">Rankings sorted by Total Score, Speed (Time Spent), and Accuracy</p>
                    </div>

                    <div className="flex items-center gap-3">
                        <button
                            onClick={fetchLeaderboard}
                            className="bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-semibold px-4 py-2.5 rounded-xl border border-slate-800 transition flex items-center gap-2"
                        >
                            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
                            <span>Live Sync</span>
                        </button>
                        <button
                            onClick={() => navigate('/contests')}
                            className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold px-4 py-2.5 rounded-xl border border-slate-700 transition flex items-center gap-2"
                        >
                            <ArrowLeft size={14} />
                            <span>Back to Contests</span>
                        </button>
                    </div>
                </div>

                {/* Top 3 Winners Podium Banner */}
                {!loading && leaderboard.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
                        {/* 2nd Place */}
                        {top2 ? (
                            <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-700/60 rounded-3xl p-6 flex flex-col items-center text-center space-y-3 relative overflow-hidden order-2 md:order-1">
                                <div className="w-12 h-12 rounded-2xl bg-slate-400/10 border border-slate-400/30 text-slate-300 flex items-center justify-center font-bold text-xl">
                                    🥈
                                </div>
                                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">2nd Rank</span>
                                <div>
                                    <h3 className="font-bold text-white text-base">{top2.name}</h3>
                                    <p className="text-xs text-slate-400">{top2.department}</p>
                                </div>
                                <div className="bg-slate-950/80 border border-slate-800 px-4 py-2 rounded-xl text-xs flex items-center gap-4">
                                    <span className="font-extrabold text-indigo-400">{top2.totalScore} Pts</span>
                                    <span className="font-mono text-slate-400">{formatTime(top2.timeSpentSeconds)}</span>
                                </div>
                            </div>
                        ) : null}

                        {/* 1st Place (Gold Champion) */}
                        {top1 ? (
                            <div className="bg-slate-900/90 backdrop-blur-xl border-2 border-amber-500/50 shadow-2xl shadow-amber-500/10 rounded-3xl p-6 sm:p-8 flex flex-col items-center text-center space-y-4 relative overflow-hidden order-1 md:order-2 scale-105">
                                <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500"></div>
                                <div className="w-14 h-14 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center font-bold text-2xl shadow-lg shadow-amber-500/20">
                                    👑
                                </div>
                                <span className="text-xs font-extrabold text-amber-400 uppercase tracking-widest flex items-center gap-1">
                                    <Sparkles size={14} /> 1st Rank Champion
                                </span>
                                <div>
                                    <h3 className="font-extrabold text-white text-lg">{top1.name}</h3>
                                    <p className="text-xs text-slate-400">{top1.department}</p>
                                </div>
                                <div className="bg-slate-950/90 border border-amber-500/30 px-5 py-2.5 rounded-2xl text-xs flex items-center gap-4 shadow-inner">
                                    <span className="font-extrabold text-amber-400 text-sm">{top1.totalScore} Pts</span>
                                    <span className="font-mono text-slate-300">{formatTime(top1.timeSpentSeconds)}</span>
                                </div>
                            </div>
                        ) : null}

                        {/* 3rd Place */}
                        {top3 ? (
                            <div className="bg-slate-900/60 backdrop-blur-xl border border-amber-900/40 rounded-3xl p-6 flex flex-col items-center text-center space-y-3 relative overflow-hidden order-3">
                                <div className="w-12 h-12 rounded-2xl bg-amber-700/10 border border-amber-700/30 text-amber-600 flex items-center justify-center font-bold text-xl">
                                    🥉
                                </div>
                                <span className="text-xs font-bold text-amber-600 uppercase tracking-wider">3rd Rank</span>
                                <div>
                                    <h3 className="font-bold text-white text-base">{top3.name}</h3>
                                    <p className="text-xs text-slate-400">{top3.department}</p>
                                </div>
                                <div className="bg-slate-950/80 border border-slate-800 px-4 py-2 rounded-xl text-xs flex items-center gap-4">
                                    <span className="font-extrabold text-indigo-400">{top3.totalScore} Pts</span>
                                    <span className="font-mono text-slate-400">{formatTime(top3.timeSpentSeconds)}</span>
                                </div>
                            </div>
                        ) : null}
                    </div>
                )}

                {/* Filter and Search Bar */}
                <div className="bg-slate-900/60 backdrop-blur-xl border border-white/10 p-4 rounded-2xl flex flex-col sm:flex-row gap-4 items-center justify-between">
                    <div className="w-full sm:w-80 relative">
                        <Search size={16} className="absolute left-3.5 top-3 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Search candidate or department..."
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                            className="w-full bg-slate-950/80 border border-slate-800 text-white text-xs rounded-xl pl-10 pr-3.5 py-2.5 focus:outline-none focus:border-indigo-500"
                        />
                    </div>

                    <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
                        <Filter size={14} className="text-slate-400 shrink-0 hidden sm:block" />
                        {departments.map(dept => (
                            <button
                                key={dept}
                                onClick={() => setSelectedDept(dept)}
                                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                                    selectedDept === dept
                                        ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                                        : 'bg-slate-950/80 border border-slate-800 text-slate-400 hover:text-slate-200'
                                }`}
                            >
                                {dept}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Full Leaderboard Data Table */}
                <div className="bg-slate-900/60 backdrop-blur-xl border border-white/10 rounded-3xl overflow-hidden shadow-2xl">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs text-slate-300">
                            <thead className="bg-slate-950/80 text-slate-400 font-semibold uppercase border-b border-slate-800">
                                <tr>
                                    <th className="px-5 py-4">Rank</th>
                                    <th className="px-5 py-4">Candidate Name</th>
                                    <th className="px-5 py-4">Department</th>
                                    <th className="px-5 py-4 text-center">Score</th>
                                    <th className="px-5 py-4 text-center">Correct Qs</th>
                                    <th className="px-5 py-4 text-center">Time Spent</th>
                                    <th className="px-5 py-4 text-center">Violations</th>
                                    <th className="px-5 py-4">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/60">
                                {loading ? (
                                    <tr>
                                        <td colSpan="8" className="px-5 py-12 text-center text-slate-500">
                                            Loading leaderboard ranks...
                                        </td>
                                    </tr>
                                ) : filteredLeaderboard.length === 0 ? (
                                    <tr>
                                        <td colSpan="8" className="px-5 py-12 text-center text-slate-500">
                                            No leaderboard records match your department or search query.
                                        </td>
                                    </tr>
                                ) : (
                                    filteredLeaderboard.map(item => {
                                        const isGold = item.rank === 1;
                                        const isSilver = item.rank === 2;
                                        const isBronze = item.rank === 3;

                                        return (
                                            <tr key={item.studentId} className={`transition ${
                                                isGold 
                                                    ? 'bg-amber-500/5 hover:bg-amber-500/10' 
                                                    : isSilver 
                                                    ? 'bg-slate-400/5 hover:bg-slate-400/10' 
                                                    : isBronze 
                                                    ? 'bg-amber-900/5 hover:bg-amber-900/10' 
                                                    : 'hover:bg-slate-800/40'
                                            }`}>
                                                <td className="px-5 py-4 font-mono font-bold">
                                                    <div className="flex items-center gap-2">
                                                        {isGold && <span className="text-base">👑</span>}
                                                        {isSilver && <span className="text-base">🥈</span>}
                                                        {isBronze && <span className="text-base">🥉</span>}
                                                        <span className={isGold ? 'text-amber-400' : 'text-indigo-400'}>
                                                            #{item.rank}
                                                        </span>
                                                    </div>
                                                </td>

                                                <td className="px-5 py-4 font-semibold text-white">
                                                    {item.name}
                                                </td>

                                                <td className="px-5 py-4 text-slate-300">
                                                    {item.department}
                                                </td>

                                                <td className="px-5 py-4 text-center font-extrabold text-white text-sm">
                                                    {item.totalScore}
                                                </td>

                                                <td className="px-5 py-4 text-center text-slate-300 font-mono">
                                                    {item.correctCount}
                                                </td>

                                                <td className="px-5 py-4 text-center font-mono text-[11px] text-slate-300">
                                                    {formatTime(item.timeSpentSeconds)}
                                                </td>

                                                <td className="px-5 py-4 text-center">
                                                    {item.securityViolations > 0 ? (
                                                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-500/10 border border-amber-500/20 text-amber-400">
                                                            {item.securityViolations} Event(s)
                                                        </span>
                                                    ) : (
                                                        <span className="text-slate-500 font-mono">0</span>
                                                    )}
                                                </td>

                                                <td className="px-5 py-4">
                                                    <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
                                                        {item.status}
                                                    </span>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default ContestLeaderboard;
