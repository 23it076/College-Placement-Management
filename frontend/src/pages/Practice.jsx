import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import Navbar from '../components/Navbar';
import { 
    ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, 
    PieChart, Pie, Cell, Legend 
} from 'recharts';
import { 
    BookOpen, Target, Award, Clock, CheckCircle2, XCircle, 
    ChevronRight, ArrowLeft, RefreshCw, BarChart2, Zap, AlertTriangle
} from 'lucide-react';

const TOPICS = [
    { id: 'All', title: 'All Topics Mix', desc: 'Comprehensive practice set across all aptitude areas', color: 'indigo', icon: Zap },
    { id: 'Aptitude', title: 'Quantitative Aptitude', desc: 'Numbers, percentages, ratios, time & work, algebra', color: 'blue', icon: Target },
    { id: 'Logical Reasoning', title: 'Logical Reasoning', desc: 'Puzzles, series, blood relations, syllogisms', color: 'purple', icon: BookOpen },
    { id: 'Verbal', title: 'Verbal Ability', desc: 'Grammar, reading comprehension, vocabulary, synonyms', color: 'emerald', icon: Award },
    { id: 'Technical', title: 'Technical CS Concepts', desc: 'Data structures, algorithms, OS, DBMS, networking', color: 'amber', icon: BarChart2 },
    { id: 'Coding', title: 'Coding & Logic', desc: 'Code output prediction, syntax, complexity analysis', color: 'rose', icon: CheckCircle2 }
];

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#3b82f6'];

const Practice = () => {
    const navigate = useNavigate();

    // Mode state: 'DASHBOARD' | 'ACTIVE_SESSION' | 'RESULTS'
    const [viewMode, setViewMode] = useState('DASHBOARD');
    const [activeTab, setActiveTab] = useState('PRACTICE'); // 'PRACTICE' | 'ANALYTICS'

    // Practice Config State
    const [selectedTopic, setSelectedTopic] = useState('All');
    const [selectedDifficulty, setSelectedDifficulty] = useState('All');
    const [questionCount, setQuestionCount] = useState(10);

    // Active Session State
    const [questions, setQuestions] = useState([]);
    const [currentIdx, setCurrentIdx] = useState(0);
    const [userAnswers, setUserAnswers] = useState({}); // { questionId: selectedIndex }
    const [secondsElapsed, setSecondsElapsed] = useState(0);
    const [loadingQuestions, setLoadingQuestions] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Results State
    const [sessionResult, setSessionResult] = useState(null);

    // Analytics State
    const [stats, setStats] = useState(null);
    const [loadingStats, setLoadingStats] = useState(true);

    // Timer Effect for Active Session
    useEffect(() => {
        let interval = null;
        if (viewMode === 'ACTIVE_SESSION') {
            interval = setInterval(() => {
                setSecondsElapsed(prev => prev + 1);
            }, 1000);
        } else {
            clearInterval(interval);
        }
        return () => clearInterval(interval);
    }, [viewMode]);

    const getToken = () => localStorage.getItem('token') || (JSON.parse(localStorage.getItem('user') || '{}')?.token);

    // Fetch Stats on Mount & Tab Change
    const fetchStats = async () => {
        try {
            setLoadingStats(true);
            const token = getToken();
            const { data } = await axios.get('/api/practice/stats', {
                headers: { Authorization: `Bearer ${token}` }
            });
            setStats(data);
        } catch (error) {
            console.error('Error fetching practice stats:', error);
        } finally {
            setLoadingStats(false);
        }
    };

    useEffect(() => {
        fetchStats();
    }, []);

    // Start Practice Session
    const handleStartPractice = async (topicId = selectedTopic) => {
        try {
            setLoadingQuestions(true);
            const token = getToken();
            const response = await axios.get('/api/practice/questions', {
                params: {
                    topic: topicId,
                    difficulty: selectedDifficulty,
                    limit: questionCount
                },
                headers: { Authorization: `Bearer ${token}` }
            });

            if (!response.data.questions || response.data.questions.length === 0) {
                toast.error('No practice questions available for selected filters');
                return;
            }

            setQuestions(response.data.questions);
            setSelectedTopic(topicId);
            setUserAnswers({});
            setCurrentIdx(0);
            setSecondsElapsed(0);
            setViewMode('ACTIVE_SESSION');
        } catch (error) {
            console.error('Start Practice Error:', error);
            toast.error(error.response?.data?.message || 'Failed to start practice session');
        } finally {
            setLoadingQuestions(false);
        }
    };

    // Option Selection
    const handleSelectOption = (questionId, optionIdx) => {
        setUserAnswers(prev => ({
            ...prev,
            [questionId]: optionIdx
        }));
    };

    // Submit Practice Set
    const handleSubmitPractice = async () => {
        try {
            setIsSubmitting(true);
            const token = getToken();

            const formattedAnswers = questions.map(q => ({
                questionId: q._id,
                selectedOptionIndex: userAnswers[q._id] !== undefined ? userAnswers[q._id] : -1
            }));

            const { data } = await axios.post('/api/practice/submit', {
                topic: selectedTopic,
                difficulty: selectedDifficulty,
                timeSpentSeconds: secondsElapsed,
                answers: formattedAnswers
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });

            setSessionResult(data);
            setViewMode('RESULTS');
            toast.success('Practice set submitted successfully!');
            fetchStats(); // Refresh stats in background
        } catch (error) {
            console.error('Submit Practice Error:', error);
            toast.error(error.response?.data?.message || 'Failed to submit practice set');
        } finally {
            setIsSubmitting(false);
        }
    };

    const formatTime = (secs) => {
        const mins = Math.floor(secs / 60);
        const remSecs = secs % 60;
        return `${mins}m ${remSecs < 10 ? '0' : ''}${remSecs}s`;
    };

    // Render Mode: Active Practice Session
    if (viewMode === 'ACTIVE_SESSION') {
        const currentQ = questions[currentIdx];
        const isAnswered = userAnswers[currentQ?._id] !== undefined;

        return (
            <div className="min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-8">
                <div className="max-w-5xl mx-auto space-y-6">
                    {/* Header Bar */}
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-slate-900/80 backdrop-blur-md border border-white/10 p-5 rounded-2xl">
                        <div>
                            <span className="text-xs uppercase tracking-wider font-semibold text-indigo-400">
                                Practice Session • {selectedTopic} ({selectedDifficulty})
                            </span>
                            <h2 className="text-xl font-bold text-white mt-0.5">Question {currentIdx + 1} of {questions.length}</h2>
                        </div>

                        <div className="flex items-center gap-4">
                            <div className="flex items-center gap-2 bg-slate-950/80 border border-slate-800 px-3.5 py-1.5 rounded-xl text-xs font-mono text-slate-300">
                                <Clock size={14} className="text-indigo-400" />
                                <span>{formatTime(secondsElapsed)}</span>
                            </div>
                            <button
                                onClick={() => {
                                    if (window.confirm('Are you sure you want to quit this practice session? Progress will not be saved.')) {
                                        setViewMode('DASHBOARD');
                                    }
                                }}
                                className="text-xs font-medium text-slate-400 hover:text-red-400 transition"
                            >
                                Quit Session
                            </button>
                        </div>
                    </div>

                    {/* Question Card */}
                    <div className="bg-slate-900/70 backdrop-blur-md border border-white/10 rounded-2xl p-6 sm:p-8 space-y-6 shadow-2xl">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                                {currentQ?.topic} • {currentQ?.difficulty || 'Medium'}
                            </span>
                            <span className="text-xs text-slate-400 font-mono">ID: #{currentIdx + 1}</span>
                        </div>

                        <p className="text-base sm:text-lg font-medium text-slate-100 leading-relaxed">
                            {currentQ?.questionText}
                        </p>

                        {/* Options List */}
                        <div className="grid grid-cols-1 gap-3 pt-2">
                            {currentQ?.options?.map((opt, oIdx) => {
                                const selected = userAnswers[currentQ._id] === oIdx;
                                return (
                                    <button
                                        key={oIdx}
                                        onClick={() => handleSelectOption(currentQ._id, oIdx)}
                                        className={`w-full text-left p-4 rounded-xl border transition-all flex items-start gap-4 ${
                                            selected 
                                                ? 'bg-indigo-600/20 border-indigo-500 text-white shadow-lg shadow-indigo-500/10' 
                                                : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:bg-slate-800/40 hover:border-slate-700'
                                        }`}
                                    >
                                        <span className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${
                                            selected ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400'
                                        }`}>
                                            {String.fromCharCode(65 + oIdx)}
                                        </span>
                                        <span className="text-sm pt-0.5">{opt}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Footer Controls */}
                    <div className="flex items-center justify-between pt-2">
                        <button
                            onClick={() => setCurrentIdx(prev => Math.max(0, prev - 1))}
                            disabled={currentIdx === 0}
                            className="bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-xs font-semibold px-5 py-2.5 rounded-xl border border-slate-700 transition"
                        >
                            Previous
                        </button>

                        <div className="flex items-center gap-3">
                            {currentIdx < questions.length - 1 ? (
                                <button
                                    onClick={() => setCurrentIdx(prev => Math.min(questions.length - 1, prev + 1))}
                                    className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-6 py-2.5 rounded-xl transition flex items-center gap-2"
                                >
                                    <span>Next Question</span>
                                    <ChevronRight size={16} />
                                </button>
                            ) : (
                                <button
                                    onClick={handleSubmitPractice}
                                    disabled={isSubmitting}
                                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-6 py-2.5 rounded-xl transition shadow-lg shadow-emerald-600/20 flex items-center gap-2"
                                >
                                    {isSubmitting ? 'Evaluating...' : 'Submit Practice Set'}
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // Render Mode: Immediate Results & Step-by-Step Explanations
    if (viewMode === 'RESULTS' && sessionResult) {
        const { score, correctAnswers, totalQuestions, detailedFeedback, timeSpentSeconds } = sessionResult;

        return (
            <div className="min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-8">
                <div className="max-w-4xl mx-auto space-y-6">
                    {/* Header */}
                    <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                        <div>
                            <h1 className="text-2xl font-bold text-white">Practice Session Summary</h1>
                            <p className="text-sm text-slate-400 mt-1">Instant Feedback & Step-by-Step Solutions</p>
                        </div>
                        <button
                            onClick={() => setViewMode('DASHBOARD')}
                            className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold px-4 py-2.5 rounded-xl border border-slate-700 transition flex items-center gap-2"
                        >
                            <ArrowLeft size={16} />
                            <span>Back to Practice Hub</span>
                        </button>
                    </div>

                    {/* Result Banner Card */}
                    <div className="bg-slate-900/80 backdrop-blur-md border border-white/10 rounded-2xl p-6 sm:p-8 grid grid-cols-1 md:grid-cols-3 gap-6 items-center shadow-2xl">
                        <div className="flex flex-col items-center md:items-start text-center md:text-left">
                            <span className="text-xs uppercase tracking-wider font-semibold text-slate-400 mb-1">Score Accuracy</span>
                            <div className="text-3xl font-extrabold text-indigo-400">
                                {score}%
                            </div>
                            <span className="text-xs text-slate-400 mt-1">{correctAnswers} of {totalQuestions} Correct</span>
                        </div>

                        <div className="flex flex-col items-center border-y md:border-y-0 md:border-x border-slate-800 py-4 md:py-0">
                            <span className="text-xs uppercase tracking-wider font-semibold text-slate-400 mb-1">Time Elapsed</span>
                            <div className="text-2xl font-bold text-white">
                                {formatTime(timeSpentSeconds)}
                            </div>
                            <span className="text-xs text-slate-400 mt-1">Avg ~{Math.round(timeSpentSeconds / totalQuestions)}s / question</span>
                        </div>

                        <div className="flex flex-col items-center md:items-end">
                            <button
                                onClick={() => handleStartPractice(selectedTopic)}
                                className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-5 py-3 rounded-xl transition flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/20"
                            >
                                <RefreshCw size={16} />
                                <span>Try Another Set</span>
                            </button>
                        </div>
                    </div>

                    {/* Question Feedback List */}
                    <div className="space-y-4">
                        <h2 className="text-lg font-semibold text-slate-100">Step-by-Step Question Breakdown</h2>

                        {detailedFeedback.map((fb, idx) => (
                            <div key={idx} className="bg-slate-900/70 backdrop-blur-md border border-white/10 rounded-2xl p-6 space-y-4">
                                <div className="flex items-start justify-between gap-4 border-b border-slate-800/80 pb-3">
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs font-bold text-indigo-400 bg-indigo-500/10 px-2.5 py-1 rounded-lg border border-indigo-500/20">
                                            Q{idx + 1}. {fb.topic}
                                        </span>
                                        <span className="text-xs text-slate-400 font-medium">({fb.difficulty})</span>
                                    </div>
                                    <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
                                        fb.isCorrect
                                            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                                            : 'bg-red-500/10 border-red-500/30 text-red-400'
                                    }`}>
                                        {fb.isCorrect ? (
                                            <>
                                                <CheckCircle2 size={14} />
                                                <span>Correct</span>
                                            </>
                                        ) : (
                                            <>
                                                <XCircle size={14} />
                                                <span>Incorrect</span>
                                            </>
                                        )}
                                    </div>
                                </div>

                                <p className="text-sm font-medium text-slate-200">{fb.questionText}</p>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                                    {fb.options?.map((opt, oIdx) => {
                                        let style = 'bg-slate-950/80 border-slate-800 text-slate-400';
                                        if (oIdx === fb.correctOptionIndex) {
                                            style = 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300 font-semibold';
                                        } else if (oIdx === fb.selectedOptionIndex && !fb.isCorrect) {
                                            style = 'bg-red-500/10 border-red-500/40 text-red-300 font-semibold';
                                        }

                                        return (
                                            <div key={oIdx} className={`p-3 rounded-xl border flex items-center gap-3 ${style}`}>
                                                <span className="w-5 h-5 rounded flex items-center justify-center font-bold bg-slate-900 border border-slate-700 shrink-0">
                                                    {String.fromCharCode(65 + oIdx)}
                                                </span>
                                                <span>{opt}</span>
                                            </div>
                                        );
                                    })}
                                </div>

                                {/* Detailed Explanation Box */}
                                <div className="bg-indigo-950/30 border border-indigo-500/20 p-4 rounded-xl text-xs text-slate-300 space-y-1">
                                    <div className="flex items-center gap-1.5 text-indigo-400 font-semibold">
                                        <Zap size={14} />
                                        <span>Step-by-Step Solution Logic</span>
                                    </div>
                                    <p className="leading-relaxed text-slate-300 pt-1">{fb.explanation}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        );
    }

    // Render Mode: Main Practice Dashboard & Performance Analytics
    const weakTopics = stats?.topicBreakdown?.filter(t => t.accuracyPercentage < 60) || [];

    return (
        <div className="min-h-screen bg-slate-950 text-slate-100">
            <Navbar />

            <main className="pt-24 p-4 sm:p-8 max-w-7xl mx-auto space-y-8">
                {/* Header Banner */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-slate-900/60 backdrop-blur-xl border border-white/10 p-6 sm:p-8 rounded-3xl shadow-2xl">
                    <div className="space-y-2">
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-semibold">
                            <Target size={14} />
                            <span>Zero-Stress Practice Engine</span>
                        </div>
                        <h1 className="text-3xl font-extrabold text-white tracking-tight">Aptitude & Technical Practice Hub</h1>
                        <p className="text-sm text-slate-400 max-w-2xl">
                            Master placement examination topics through untimed practice, instant solution breakdowns, and personalized performance charts.
                        </p>
                    </div>

                    {/* Navigation Tabs */}
                    <div className="flex bg-slate-950/80 p-1.5 rounded-2xl border border-slate-800 self-start md:self-auto">
                        <button
                            onClick={() => setActiveTab('PRACTICE')}
                            className={`px-5 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                                activeTab === 'PRACTICE'
                                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                                    : 'text-slate-400 hover:text-slate-200'
                            }`}
                        >
                            <BookOpen size={16} />
                            <span>Practice Sets</span>
                        </button>
                        <button
                            onClick={() => setActiveTab('ANALYTICS')}
                            className={`px-5 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                                activeTab === 'ANALYTICS'
                                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                                    : 'text-slate-400 hover:text-slate-200'
                            }`}
                        >
                            <BarChart2 size={16} />
                            <span>Analytics</span>
                        </button>
                    </div>
                </div>

                {/* Overall Summary Stats Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-slate-900/60 backdrop-blur-xl border border-white/10 p-5 rounded-2xl space-y-1">
                        <span className="text-xs uppercase tracking-wider font-semibold text-slate-400">Total Practice Sessions</span>
                        <div className="text-2xl font-extrabold text-white">{stats?.totalSessions || 0}</div>
                        <span className="text-xs text-slate-400">Completed sets</span>
                    </div>

                    <div className="bg-slate-900/60 backdrop-blur-xl border border-white/10 p-5 rounded-2xl space-y-1">
                        <span className="text-xs uppercase tracking-wider font-semibold text-slate-400">Questions Solved</span>
                        <div className="text-2xl font-extrabold text-indigo-400">{stats?.totalQuestionsAttempted || 0}</div>
                        <span className="text-xs text-slate-400">{stats?.totalCorrect || 0} Correct</span>
                    </div>

                    <div className="bg-slate-900/60 backdrop-blur-xl border border-white/10 p-5 rounded-2xl space-y-1">
                        <span className="text-xs uppercase tracking-wider font-semibold text-slate-400">Overall Accuracy</span>
                        <div className="text-2xl font-extrabold text-emerald-400">{stats?.overallAccuracy || 0}%</div>
                        <span className="text-xs text-slate-400">Average accuracy rate</span>
                    </div>

                    <div className="bg-slate-900/60 backdrop-blur-xl border border-white/10 p-5 rounded-2xl space-y-1">
                        <span className="text-xs uppercase tracking-wider font-semibold text-slate-400">Total Practice Time</span>
                        <div className="text-2xl font-extrabold text-amber-400">{formatTime(stats?.totalTimeSpentSeconds || 0)}</div>
                        <span className="text-xs text-slate-400">Time spent learning</span>
                    </div>
                </div>

                {/* TAB 1: PRACTICE SETS DASHBOARD */}
                {activeTab === 'PRACTICE' && (
                    <div className="space-y-6">
                        {/* Topic Configuration Selector Bar */}
                        <div className="bg-slate-900/60 backdrop-blur-xl border border-white/10 p-5 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                            <div className="flex flex-wrap items-center gap-4">
                                <div className="flex items-center gap-2">
                                    <span className="text-xs font-semibold text-slate-400">Difficulty:</span>
                                    <select
                                        value={selectedDifficulty}
                                        onChange={e => setSelectedDifficulty(e.target.value)}
                                        className="bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-indigo-500"
                                    >
                                        <option value="All">All Difficulties</option>
                                        <option value="Easy">Easy</option>
                                        <option value="Medium">Medium</option>
                                        <option value="Hard">Hard</option>
                                    </select>
                                </div>

                                <div className="flex items-center gap-2">
                                    <span className="text-xs font-semibold text-slate-400">Questions:</span>
                                    <select
                                        value={questionCount}
                                        onChange={e => setQuestionCount(Number(e.target.value))}
                                        className="bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-indigo-500"
                                    >
                                        <option value={5}>5 Questions</option>
                                        <option value={10}>10 Questions</option>
                                        <option value={15}>15 Questions</option>
                                        <option value={20}>20 Questions</option>
                                    </select>
                                </div>
                            </div>

                            <button
                                onClick={() => handleStartPractice(selectedTopic)}
                                disabled={loadingQuestions}
                                className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-6 py-2.5 rounded-xl transition shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-2"
                            >
                                {loadingQuestions ? 'Loading Questions...' : `Start ${selectedTopic} Practice`}
                            </button>
                        </div>

                        {/* Topic Selector Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {TOPICS.map(topic => {
                                const IconComponent = topic.icon;
                                const isSelected = selectedTopic === topic.id;
                                const topicStat = stats?.topicBreakdown?.find(t => t.topic === topic.id);

                                return (
                                    <div
                                        key={topic.id}
                                        onClick={() => setSelectedTopic(topic.id)}
                                        className={`group p-6 rounded-2xl border transition-all cursor-pointer space-y-4 relative overflow-hidden ${
                                            isSelected
                                                ? 'bg-slate-900/90 border-indigo-500/60 shadow-xl shadow-indigo-500/10'
                                                : 'bg-slate-900/40 border-white/5 hover:border-slate-700 hover:bg-slate-900/60'
                                        }`}
                                    >
                                        <div className="flex items-start justify-between">
                                            <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center">
                                                <IconComponent size={20} />
                                            </div>
                                            {topicStat && (
                                                <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${
                                                    topicStat.accuracyPercentage >= 70
                                                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                                                        : 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                                                }`}>
                                                    {topicStat.accuracyPercentage}% Accuracy
                                                </span>
                                            )}
                                        </div>

                                        <div>
                                            <h3 className="text-base font-bold text-white group-hover:text-indigo-400 transition">
                                                {topic.title}
                                            </h3>
                                            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                                                {topic.desc}
                                            </p>
                                        </div>

                                        <div className="pt-2 flex items-center justify-between text-xs text-slate-400 border-t border-slate-800/60">
                                            <span>{topicStat ? `${topicStat.sessions} Set(s)` : 'Not Started'}</span>
                                            <span className="text-indigo-400 font-semibold flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                                                Practice Now <ChevronRight size={14} />
                                            </span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* TAB 2: PERFORMANCE ANALYTICS & RECHARTS */}
                {activeTab === 'ANALYTICS' && (
                    <div className="space-y-6">
                        {/* Weak Topic Warning Banner */}
                        {weakTopics.length > 0 && (
                            <div className="bg-amber-500/10 border border-amber-500/20 p-5 rounded-2xl flex items-start gap-4 text-amber-300">
                                <AlertTriangle size={22} className="shrink-0 mt-0.5" />
                                <div>
                                    <h4 className="text-sm font-bold">Recommended Improvement Areas</h4>
                                    <p className="text-xs text-amber-300/80 mt-1">
                                        Your accuracy is under 60% in: {weakTopics.map(t => t.topic).join(', ')}. Try taking targeted practice sets in these categories to strengthen your placement readiness.
                                    </p>
                                </div>
                            </div>
                        )}

                        {/* Charts Grid */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            {/* Bar Chart: Accuracy by Topic */}
                            <div className="bg-slate-900/60 backdrop-blur-xl border border-white/10 p-6 rounded-2xl space-y-4">
                                <h3 className="text-base font-bold text-white flex items-center gap-2">
                                    <BarChart2 size={18} className="text-indigo-400" />
                                    Topic-Wise Accuracy (%)
                                </h3>

                                <div className="h-64 w-full pt-4">
                                    {stats?.topicBreakdown && stats.topicBreakdown.length > 0 ? (
                                        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                                            <BarChart data={stats.topicBreakdown}>
                                                <XAxis dataKey="topic" stroke="#94a3b8" fontSize={11} />
                                                <YAxis stroke="#94a3b8" fontSize={11} domain={[0, 100]} />
                                                <Tooltip 
                                                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }}
                                                    itemStyle={{ color: '#818cf8' }}
                                                />
                                                <Bar dataKey="accuracyPercentage" fill="#6366f1" radius={[6, 6, 0, 0]} />
                                            </BarChart>
                                        </ResponsiveContainer>
                                    ) : (
                                        <div className="h-full flex items-center justify-center text-xs text-slate-500">
                                            No practice data available yet. Complete a session to see performance charts!
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Donut Chart: Questions Attempted by Topic */}
                            <div className="bg-slate-900/60 backdrop-blur-xl border border-white/10 p-6 rounded-2xl space-y-4">
                                <h3 className="text-base font-bold text-white flex items-center gap-2">
                                    <Target size={18} className="text-emerald-400" />
                                    Question Distribution by Topic
                                </h3>

                                <div className="h-64 w-full pt-4">
                                    {stats?.topicBreakdown && stats.topicBreakdown.length > 0 ? (
                                        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                                            <PieChart>
                                                <Pie
                                                    data={stats.topicBreakdown}
                                                    dataKey="totalQuestions"
                                                    nameKey="topic"
                                                    cx="50%"
                                                    cy="50%"
                                                    innerRadius={55}
                                                    outerRadius={80}
                                                    paddingAngle={5}
                                                >
                                                    {stats.topicBreakdown.map((entry, index) => (
                                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                                    ))}
                                                </Pie>
                                                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }} />
                                                <Legend wrapperStyle={{ fontSize: '11px', color: '#94a3b8' }} />
                                            </PieChart>
                                        </ResponsiveContainer>
                                    ) : (
                                        <div className="h-full flex items-center justify-center text-xs text-slate-500">
                                            No practice data available yet. Complete a session to see topic distribution!
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Recent Attempts History Table */}
                        <div className="bg-slate-900/60 backdrop-blur-xl border border-white/10 rounded-2xl p-6 space-y-4">
                            <h3 className="text-base font-bold text-white">Recent Practice Sessions</h3>

                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs text-slate-300">
                                    <thead className="bg-slate-950/80 text-slate-400 uppercase font-semibold border-b border-slate-800">
                                        <tr>
                                            <th className="px-4 py-3">Topic</th>
                                            <th className="px-4 py-3">Difficulty</th>
                                            <th className="px-4 py-3 text-center">Questions</th>
                                            <th className="px-4 py-3 text-center">Score %</th>
                                            <th className="px-4 py-3 text-center">Time Spent</th>
                                            <th className="px-4 py-3">Date</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-800/60">
                                        {stats?.recentAttempts?.length === 0 ? (
                                            <tr>
                                                <td colSpan="6" className="px-4 py-6 text-center text-slate-500">
                                                    No practice history found. Start your first session above!
                                                </td>
                                            </tr>
                                        ) : (
                                            stats?.recentAttempts?.map(att => (
                                                <tr key={att._id} className="hover:bg-slate-800/30 transition">
                                                    <td className="px-4 py-3 font-semibold text-white">{att.topic}</td>
                                                    <td className="px-4 py-3 text-slate-400">{att.difficulty}</td>
                                                    <td className="px-4 py-3 text-center">{att.correctAnswers} / {att.totalQuestions}</td>
                                                    <td className="px-4 py-3 text-center">
                                                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                                                            att.score >= 70
                                                                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                                                                : 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                                                        }`}>
                                                            {att.score}%
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3 text-center font-mono text-[11px]">
                                                        {formatTime(att.timeSpentSeconds || 0)}
                                                    </td>
                                                    <td className="px-4 py-3 text-slate-400 font-mono text-[11px]">
                                                        {new Date(att.completedAt).toLocaleDateString()}
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
};

export default Practice;
