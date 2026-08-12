import React from 'react';

const QuestionCard = ({
    question,
    questionIndex,
    totalQuestions,
    selectedOption,
    isMarkedForReview,
    onSelectOption,
    onToggleMarkForReview,
    onClearSelection
}) => {
    if (!question) return null;

    return (
        <div className="bg-slate-900/70 backdrop-blur-md border border-white/10 shadow-2xl rounded-2xl p-6 sm:p-8 flex flex-col h-full">
            {/* Header / Info */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-6">
                <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-indigo-400 bg-indigo-500/10 px-3 py-1 rounded-full border border-indigo-500/20">
                        Question {questionIndex + 1} of {totalQuestions}
                    </span>
                    {question.topic && (
                        <span className="ml-2 text-xs font-medium text-slate-400">
                            • {question.topic}
                        </span>
                    )}
                </div>
                <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-400 font-medium">
                        Marks: <strong className="text-slate-200">{question.marks || 1}</strong>
                    </span>
                    {question.negativeMarks > 0 && (
                        <span className="text-xs text-red-400 font-medium">
                            (-{question.negativeMarks})
                        </span>
                    )}
                </div>
            </div>

            {/* Question Statement */}
            <div className="mb-8">
                <h2 className="text-lg sm:text-xl font-medium text-slate-100 leading-relaxed whitespace-pre-line">
                    {question.questionText}
                </h2>
            </div>

            {/* Options List */}
            <div className="space-y-3 mb-8 flex-1">
                {question.options?.map((option, idx) => {
                    const isSelected = selectedOption === idx;
                    return (
                        <button
                            key={idx}
                            onClick={() => onSelectOption(idx)}
                            className={`w-full text-left p-4 rounded-xl border transition-all duration-200 flex items-start gap-4 ${
                                isSelected
                                    ? 'bg-indigo-600/20 border-indigo-500 text-white shadow-lg shadow-indigo-500/10'
                                    : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:bg-slate-800/40 hover:border-slate-700'
                            }`}
                        >
                            <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 border ${
                                isSelected
                                    ? 'bg-indigo-600 border-indigo-400 text-white'
                                    : 'bg-slate-900 border-slate-700 text-slate-400'
                            }`}>
                                {String.fromCharCode(65 + idx)}
                            </span>
                            <span className="text-sm sm:text-base leading-snug">{option}</span>
                        </button>
                    );
                })}
            </div>

            {/* Action Bar */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-800/60 mt-auto">
                <button
                    onClick={onToggleMarkForReview}
                    className={`px-4 py-2 rounded-xl text-xs font-semibold border transition flex items-center gap-2 ${
                        isMarkedForReview
                            ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                            : 'bg-slate-800/50 border-slate-700 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                    }`}
                >
                    <svg className="w-4 h-4" fill={isMarkedForReview ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                    </svg>
                    {isMarkedForReview ? 'Marked for Review' : 'Mark for Review'}
                </button>

                {selectedOption !== null && selectedOption !== undefined && selectedOption !== -1 && (
                    <button
                        onClick={onClearSelection}
                        className="text-xs text-slate-400 hover:text-slate-200 underline underline-offset-4 transition"
                    >
                        Clear Selection
                    </button>
                )}
            </div>
        </div>
    );
};

export default QuestionCard;
