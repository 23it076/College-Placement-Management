import React, { useState, useEffect, useRef } from 'react';
import { Send, User, Shield, Briefcase, CheckCheck, Clock } from 'lucide-react';

const ChatThread = ({ conversation, messages, currentUser, onSendMessage, sending }) => {
    const [text, setText] = useState('');
    const messagesEndRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    if (!conversation) {
        return (
            <div className="h-full flex flex-col items-center justify-center text-center p-8 bg-slate-900/40 rounded-2xl border border-slate-800">
                <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center mb-4">
                    <User size={32} />
                </div>
                <h3 className="text-xl font-bold text-slate-200 mb-2">Select a Conversation</h3>
                <p className="text-sm text-slate-400 max-w-sm">
                    Choose a conversation thread from the sidebar or start a new message with authorized contacts.
                </p>
            </div>
        );
    }

    // Identify the recipient in this conversation
    const recipient = conversation.participants?.find(
        (p) => p._id !== currentUser?._id && p._id !== currentUser?.id
    ) || conversation.participants?.[0];

    const getRoleBadge = (role) => {
        switch (role) {
            case 'admin':
            case 'superadmin':
                return (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-purple-500/15 text-purple-400 border border-purple-500/30">
                        <Shield size={12} /> Admin
                    </span>
                );
            case 'hr':
                return (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30">
                        <Briefcase size={12} /> HR Rep
                    </span>
                );
            default:
                return (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
                        <User size={12} /> Student
                    </span>
                );
        }
    };

    const handleSend = (e) => {
        e.preventDefault();
        if (!text.trim() || sending) return;
        onSendMessage(text.trim());
        setText('');
    };

    const formatTimestamp = (dateString) => {
        if (!dateString) return '';
        const d = new Date(dateString);
        return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    return (
        <div className="h-full flex flex-col bg-slate-900/60 backdrop-blur-xl rounded-2xl border border-slate-800 shadow-2xl overflow-hidden">
            {/* Header */}
            <div className="px-6 py-4 bg-slate-900/80 border-b border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 text-white flex items-center justify-center font-bold text-base shadow-md shadow-indigo-600/20">
                        {recipient?.name ? recipient.name.charAt(0).toUpperCase() : 'U'}
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <h3 className="font-bold text-slate-100 text-base">{recipient?.name || 'User'}</h3>
                            {getRoleBadge(recipient?.role)}
                        </div>
                        <p className="text-xs text-slate-400">
                            {recipient?.email} {recipient?.department ? `• ${recipient.department}` : ''}
                        </p>
                    </div>
                </div>
            </div>

            {/* Message Viewport */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {messages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-slate-400 text-center">
                        <Clock size={32} className="text-slate-600 mb-2" />
                        <p className="text-sm">No messages yet. Send a greeting to start chatting!</p>
                    </div>
                ) : (
                    messages.map((msg) => {
                        const isSender =
                            (msg.sender?._id || msg.sender) === currentUser?._id ||
                            (msg.sender?._id || msg.sender) === currentUser?.id;

                        return (
                            <div
                                key={msg._id || msg.id}
                                className={`flex ${isSender ? 'justify-end' : 'justify-start'}`}
                            >
                                <div className="max-w-[75%] space-y-1">
                                    <div
                                        className={`px-4 py-3 text-sm leading-relaxed ${
                                            isSender
                                                ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white rounded-2xl rounded-tr-none shadow-md'
                                                : 'bg-slate-800/90 border border-slate-700/60 text-slate-100 rounded-2xl rounded-tl-none shadow-sm'
                                        }`}
                                    >
                                        {msg.text}
                                    </div>
                                    <div
                                        className={`flex items-center gap-1 text-[10px] text-slate-400 px-1 ${
                                            isSender ? 'justify-end' : 'justify-start'
                                        }`}
                                    >
                                        <span>{formatTimestamp(msg.createdAt)}</span>
                                        {isSender && (
                                            <CheckCheck
                                                size={14}
                                                className={msg.read ? 'text-indigo-400' : 'text-slate-500'}
                                            />
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Input Composer */}
            <form onSubmit={handleSend} className="p-4 bg-slate-900/90 border-t border-slate-800 flex items-center gap-3">
                <input
                    type="text"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Type your message..."
                    className="flex-1 bg-slate-800/80 border border-slate-700/60 rounded-xl px-4 py-3 text-sm text-slate-100 placeholder-slate-400 focus:outline-none focus:border-indigo-500 transition-colors"
                />
                <button
                    type="submit"
                    disabled={!text.trim() || sending}
                    className="px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold text-sm flex items-center gap-2 shadow-lg shadow-indigo-600/30 transition-all"
                >
                    <span>Send</span>
                    <Send size={16} />
                </button>
            </form>
        </div>
    );
};

export default ChatThread;
