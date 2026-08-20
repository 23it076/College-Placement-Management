import React, { useEffect, useState } from 'react';

const ScoreGauge = ({ score = 0, label = '', size = 120, strokeWidth = 10, animate = true }) => {
    const [progress, setProgress] = useState(0);

    useEffect(() => {
        if (animate) {
            const timer = setTimeout(() => setProgress(score), 100);
            return () => clearTimeout(timer);
        } else {
            setProgress(score);
        }
    }, [score, animate]);

    const radius = (size - strokeWidth) / 2;
    const circumference = radius * 2 * Math.PI;
    const strokeDashoffset = circumference - (progress / 100) * circumference;

    // Determine color scheme based on score
    const getColor = (val) => {
        if (val < 50) return {
            stroke: 'stroke-red-500',
            bg: 'bg-red-500/10',
            text: 'text-red-400',
            glow: 'shadow-red-500/20'
        };
        if (val < 75) return {
            stroke: 'stroke-amber-500',
            bg: 'bg-amber-500/10',
            text: 'text-amber-400',
            glow: 'shadow-amber-500/20'
        };
        return {
            stroke: 'stroke-emerald-500',
            bg: 'bg-emerald-500/10',
            text: 'text-emerald-400',
            glow: 'shadow-emerald-500/20'
        };
    };

    const colors = getColor(score);

    return (
        <div className="flex flex-col items-center justify-center p-4">
            <div className={`relative flex items-center justify-center rounded-full transition-shadow duration-500 shadow-lg ${colors.glow}`} style={{ width: size, height: size }}>
                <svg className="w-full h-full transform -rotate-90" viewBox={`0 0 ${size} ${size}`}>
                    {/* Background Circle */}
                    <circle
                        className="stroke-slate-800"
                        fill="transparent"
                        strokeWidth={strokeWidth}
                        r={radius}
                        cx={size / 2}
                        cy={size / 2}
                    />
                    {/* Foreground Score Circle */}
                    <circle
                        className={`transition-all duration-1000 ease-out ${colors.stroke}`}
                        fill="transparent"
                        strokeWidth={strokeWidth}
                        strokeDasharray={circumference}
                        strokeDashoffset={strokeDashoffset}
                        strokeLinecap="round"
                        r={radius}
                        cx={size / 2}
                        cy={size / 2}
                        style={{
                            filter: 'drop-shadow(0px 0px 4px currentColor)'
                        }}
                    />
                </svg>
                {/* Center text */}
                <div className="absolute flex flex-col items-center">
                    <span className="text-3xl font-extrabold tracking-tight text-white">{progress}%</span>
                </div>
            </div>
            {label && (
                <span className="mt-3 text-sm font-semibold text-slate-400 tracking-wide uppercase">{label}</span>
            )}
        </div>
    );
};

export default ScoreGauge;
