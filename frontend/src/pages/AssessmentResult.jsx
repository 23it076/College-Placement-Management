import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';

const AssessmentResult = () => {
    const { id: assessmentId } = useParams();
    const navigate = useNavigate();
    const location = useLocation();

    const [attemptResult, setAttemptResult] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchResult = async () => {
            try {
                const token = localStorage.getItem('token') || (JSON.parse(localStorage.getItem('user') || '{}')?.token);
                // If attempt result was passed via router state (from submit)
                if (location.state?.attemptId) {
                    const { data } = await axios.get(`/api/attempts/${location.state.attemptId}/result`, {
                        headers: { Authorization: `Bearer ${token}` }
                    });
                    setAttemptResult(data);
                } else if (location.state?.result?._id) {
                    const { data } = await axios.get(`/api/attempts/${location.state.result._id}/result`, {
                        headers: { Authorization: `Bearer ${token}` }
                    });
                    setAttemptResult(data);
                } else {
                    // Fetch student's own completed attempt for this assessment
                    const { data } = await axios.get(`/api/attempts/assessment/${assessmentId}/my-result`, {
                        headers: { Authorization: `Bearer ${token}` }
                    });
                    if (data) {
                        setAttemptResult(data);
                    } else {
                        toast.error('No attempt record found');
                        navigate('/dashboard');
                    }
                }

            } catch (error) {
                console.error('Error fetching result:', error);
                toast.error(error.response?.data?.message || 'Failed to load exam result');
            } finally {
                setLoading(false);
            }
        };

        fetchResult();
    }, [assessmentId, location.state, navigate]);

    if (loading) {
        return (
            <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-300">
                <div className="flex flex-col items-center gap-3">
                    <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                    <p className="text-sm font-medium">Loading Assessment Summary...</p>
                </div>
            </div>
        );
    }

    if (!attemptResult) {
        return (
            <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-slate-300 p-4">
                <p>Result not available.</p>
                <button
                    onClick={() => navigate('/dashboard')}
                    className="mt-4 bg-indigo-600 text-white text-sm font-medium px-4 py-2 rounded-xl"
                >
                    Back to Dashboard
                </button>
            </div>
        );
    }

    const assessment = attemptResult.assessmentId || {};
    const totalMarks = assessment.totalMarks || 0;
    const passingMarks = assessment.passingMarks || 0;
    const userScore = attemptResult.totalScore || 0;
    const isPassed = userScore >= passingMarks;

    // Calculate category breakdown if answers populated
    const topicStats = {};
    if (attemptResult.answers && Array.isArray(attemptResult.answers)) {
        attemptResult.answers.forEach(a => {
            const q = a.questionId;
            if (q && typeof q === 'object') {
                const topic = q.topic || 'General';
                if (!topicStats[topic]) {
                    topicStats[topic] = { total: 0, correct: 0 };
                }
                topicStats[topic].total++;
                if (a.selectedOptionIndex === q.correctOptionIndex) {
                    topicStats[topic].correct++;
                }
            }
        });
    }

    return (
        <div className="min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-8">
            <div className="max-w-4xl mx-auto space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                    <div>
                        <h1 className="text-2xl font-bold text-white">{assessment.title || 'Assessment Results'}</h1>
                        <p className="text-sm text-slate-400 mt-1">Completion Summary & Diagnostic Performance</p>
                    </div>
                    <button
                        onClick={() => navigate('/dashboard')}
                        className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium px-4 py-2 rounded-xl border border-slate-700 transition"
                    >
                        Back to Dashboard
                    </button>
                </div>

                {/* Score Card Hero Banner */}
                <div className="bg-slate-900/70 backdrop-blur-md border border-white/10 shadow-2xl rounded-2xl p-6 sm:p-8 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
                    <div className="flex flex-col items-center md:items-start text-center md:text-left">
                        <span className="text-xs uppercase tracking-wider font-semibold text-slate-400 mb-1">
                            Overall Status
                        </span>
                        <div className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-bold border ${
                            isPassed 
                                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' 
                                : 'bg-red-500/10 border-red-500/30 text-red-400'
                        }`}>
                            {isPassed ? 'PASSED' : 'NEEDS IMPROVEMENT'}
                        </div>
                    </div>

                    <div className="flex flex-col items-center border-y md:border-y-0 md:border-x border-slate-800 py-4 md:py-0">
                        <span className="text-xs uppercase tracking-wider font-semibold text-slate-400 mb-1">
                            Total Score
                        </span>
                        <div className="text-3xl font-extrabold text-white">
                            {userScore} <span className="text-sm font-normal text-slate-400">/ {totalMarks}</span>
                        </div>
                        <span className="text-xs text-slate-400 mt-1">Passing Mark: {passingMarks}</span>
                    </div>

                    <div className="flex flex-col items-center md:items-end text-center md:text-right">
                        <span className="text-xs uppercase tracking-wider font-semibold text-slate-400 mb-1">
                            Proctoring Violations
                        </span>
                        <div className="text-lg font-bold text-slate-200">
                            {attemptResult.securityViolations || 0} Event(s)
                        </div>
                        <span className="text-xs text-slate-400 mt-1">
                            Status: {attemptResult.status}
                        </span>
                    </div>
                </div>

                {/* Topic Breakdown Section */}
                {Object.keys(topicStats).length > 0 && (
                    <div className="bg-slate-900/70 backdrop-blur-md border border-white/10 shadow-2xl rounded-2xl p-6 space-y-4">
                        <h2 className="text-lg font-semibold text-slate-100">Category Accuracy Breakdown</h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {Object.entries(topicStats).map(([topic, stat]) => {
                                const percentage = Math.round((stat.correct / stat.total) * 100);
                                return (
                                    <div key={topic} className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-2">
                                        <div className="flex justify-between text-xs font-semibold text-slate-300">
                                            <span>{topic}</span>
                                            <span>{stat.correct} / {stat.total} ({percentage}%)</span>
                                        </div>
                                        <div className="w-full h-2 bg-slate-900 rounded-full overflow-hidden">
                                            <div
                                                className={`h-full transition-all ${
                                                    percentage >= 70 ? 'bg-emerald-500' : percentage >= 40 ? 'bg-amber-500' : 'bg-red-500'
                                                }`}
                                                style={{ width: `${percentage}%` }}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* Detailed Answer Review Section (if populated) */}
                {attemptResult.answers && attemptResult.answers.length > 0 && typeof attemptResult.answers[0].questionId === 'object' && (
                    <div className="bg-slate-900/70 backdrop-blur-md border border-white/10 shadow-2xl rounded-2xl p-6 space-y-6">
                        <h2 className="text-lg font-semibold text-slate-100">Question & Answer Review</h2>
                        <div className="space-y-4">
                            {attemptResult.answers.map((ans, idx) => {
                                const q = ans.questionId;
                                const isCorrect = ans.selectedOptionIndex === q.correctOptionIndex;
                                return (
                                    <div key={idx} className="bg-slate-950/60 border border-slate-800 rounded-xl p-5 space-y-3">
                                        <div className="flex items-start justify-between gap-4">
                                            <span className="text-xs font-bold text-indigo-400 bg-indigo-500/10 px-2.5 py-1 rounded">
                                                Q{idx + 1}. {q.topic}
                                            </span>
                                            <span className={`text-xs font-bold px-2 py-0.5 rounded border ${
                                                isCorrect
                                                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                                                    : 'bg-red-500/10 border-red-500/30 text-red-400'
                                            }`}>
                                                {isCorrect ? 'Correct' : 'Incorrect'}
                                            </span>
                                        </div>

                                        <p className="text-sm font-medium text-slate-200">{q.questionText}</p>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                                            {q.options?.map((opt, oIdx) => {
                                                let optStyle = 'bg-slate-900 border-slate-800 text-slate-400';
                                                if (oIdx === q.correctOptionIndex) {
                                                    optStyle = 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300 font-semibold';
                                                } else if (oIdx === ans.selectedOptionIndex) {
                                                    optStyle = 'bg-red-500/10 border-red-500/40 text-red-300 font-semibold';
                                                }

                                                return (
                                                    <div key={oIdx} className={`p-2.5 rounded-lg border ${optStyle}`}>
                                                        {String.fromCharCode(65 + oIdx)}. {opt}
                                                    </div>
                                                );
                                            })}
                                        </div>

                                        {q.explanation && (
                                            <div className="bg-slate-900/80 border border-slate-800 p-3 rounded-lg text-xs text-slate-300">
                                                <strong className="text-indigo-400">Explanation: </strong>
                                                {q.explanation}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AssessmentResult;
