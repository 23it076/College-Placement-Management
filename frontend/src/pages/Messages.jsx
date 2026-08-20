import React, { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import ChatThread from '../components/ChatThread';
import { Search, Plus, MessageSquare, User, Shield, Briefcase, X, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

const Messages = () => {
    const { user } = useAuth();
    const [conversations, setConversations] = useState([]);
    const [activeConversation, setActiveConversation] = useState(null);
    const [messages, setMessages] = useState([]);
    const [loadingConversations, setLoadingConversations] = useState(true);
    const [sending, setSending] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [isNewChatModalOpen, setIsNewChatModalOpen] = useState(false);

    // Contacts available for new conversation
    const [contacts, setContacts] = useState([]);
    const [loadingContacts, setLoadingContacts] = useState(false);

    // Fetch conversation thread list
    const fetchConversations = useCallback(async (silent = false) => {
        try {
            if (!silent) setLoadingConversations(true);
            const res = await api.get('/messages/conversations');
            setConversations(res.data);
            if (!silent) setLoadingConversations(false);
        } catch (error) {
            console.error('Failed to fetch conversations:', error);
            if (!silent) setLoadingConversations(false);
        }
    }, []);

    // Fetch messages for active conversation
    const fetchMessages = useCallback(async (convId, silent = false) => {
        if (!convId) return;
        try {
            const res = await api.get(`/messages/${convId}`);
            setMessages(res.data.messages || []);
        } catch (error) {
            console.error('Failed to fetch thread messages:', error);
        }
    }, []);

    // Initial setup and polling
    useEffect(() => {
        fetchConversations();
    }, [fetchConversations]);

    useEffect(() => {
        if (activeConversation?._id) {
            fetchMessages(activeConversation._id);
        }
    }, [activeConversation, fetchMessages]);

    // Polling interval for real-time updates (every 3 seconds)
    useEffect(() => {
        const interval = setInterval(() => {
            fetchConversations(true);
            if (activeConversation?._id) {
                fetchMessages(activeConversation._id, true);
            }
        }, 3000);

        return () => clearInterval(interval);
    }, [activeConversation, fetchConversations, fetchMessages]);

    const handleSendMessage = async (text) => {
        if (!activeConversation) return;

        const recipient = activeConversation.participants?.find(
            (p) => p._id !== user?._id && p._id !== user?.id
        ) || activeConversation.participants?.[0];

        if (!recipient) return;

        setSending(true);
        try {
            const res = await api.post('/messages/send', {
                recipientId: recipient._id,
                conversationId: activeConversation._id,
                text,
            });

            // Add new message to active thread immediately
            setMessages((prev) => [...prev, res.data.message]);
            fetchConversations(true);
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to send message');
        } finally {
            setSending(false);
        }
    };

    // Load available contacts for initiating new conversation
    const openNewChatModal = async () => {
        setIsNewChatModalOpen(true);
        setLoadingContacts(true);
        try {
            const res = await api.get('/messages/contacts');
            setContacts(Array.isArray(res.data) ? res.data : []);
        } catch (error) {
            console.error('Failed to load contacts:', error);
            toast.error('Failed to load available contacts');
        } finally {
            setLoadingContacts(false);
        }
    };

    const startConversationWithContact = async (contact) => {
        setIsNewChatModalOpen(false);

        // Check if conversation with contact already exists
        const existing = conversations.find((conv) =>
            conv.participants?.some((p) => p._id === contact._id)
        );

        if (existing) {
            setActiveConversation(existing);
            return;
        }

        // Send an initial handshake or open blank thread view
        const tempConv = {
            _id: null,
            participants: [user, contact],
            lastMessage: null,
        };
        setActiveConversation(tempConv);
    };

    const handleSelectConversation = (conv) => {
        setActiveConversation(conv);
        if (conv._id) {
            fetchMessages(conv._id);
        } else {
            setMessages([]);
        }
    };

    const filteredConversations = conversations.filter((conv) => {
        const recipient = conv.participants?.find(
            (p) => p._id !== user?._id && p._id !== user?.id
        );
        if (!recipient) return true;
        const query = searchQuery.toLowerCase();
        return (
            recipient.name?.toLowerCase().includes(query) ||
            recipient.email?.toLowerCase().includes(query) ||
            recipient.department?.toLowerCase().includes(query)
        );
    });

    const getRoleBadge = (role) => {
        switch (role) {
            case 'admin':
            case 'superadmin':
                return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-500/20 text-purple-400">ADMIN</span>;
            case 'hr':
                return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-400">HR</span>;
            default:
                return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-500/20 text-indigo-400">STUDENT</span>;
        }
    };

    return (
        <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
            <Navbar />

            <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-8 flex gap-6 h-[calc(100vh-2rem)]">
                {/* Left Sidebar: Threads List */}
                <div className="w-full md:w-80 lg:w-96 flex flex-col bg-slate-900/60 backdrop-blur-xl rounded-2xl border border-slate-800 shadow-2xl overflow-hidden">
                    {/* Sidebar Header */}
                    <div className="p-4 border-b border-slate-800 space-y-3">
                        <div className="flex items-center justify-between">
                            <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                                <MessageSquare size={20} className="text-indigo-400" />
                                Messages
                            </h2>
                            <button
                                onClick={openNewChatModal}
                                className="p-2 rounded-xl bg-indigo-600/20 text-indigo-400 hover:bg-indigo-600/30 transition-colors flex items-center gap-1 text-xs font-semibold"
                                title="Start New Conversation"
                            >
                                <Plus size={16} />
                                <span>New</span>
                            </button>
                        </div>

                        {/* Search Bar */}
                        <div className="relative">
                            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search conversations..."
                                className="w-full bg-slate-800/80 border border-slate-700/60 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-100 placeholder-slate-400 focus:outline-none focus:border-indigo-500 transition-colors"
                            />
                        </div>
                    </div>

                    {/* Conversation List */}
                    <div className="flex-1 overflow-y-auto divide-y divide-slate-800/40">
                        {loadingConversations ? (
                            <div className="p-8 text-center text-slate-400 flex items-center justify-center gap-2">
                                <Loader2 size={18} className="animate-spin text-indigo-400" />
                                <span>Loading threads...</span>
                            </div>
                        ) : filteredConversations.length === 0 ? (
                            <div className="p-8 text-center text-slate-400">
                                <p className="text-xs">No conversation threads found.</p>
                                <button
                                    onClick={openNewChatModal}
                                    className="mt-3 text-xs text-indigo-400 hover:underline font-semibold"
                                >
                                    Start a new conversation
                                </button>
                            </div>
                        ) : (
                            filteredConversations.map((conv) => {
                                const recipient = conv.participants?.find(
                                    (p) => p._id !== user?._id && p._id !== user?.id
                                ) || conv.participants?.[0];

                                const isActive = activeConversation?._id === conv._id;

                                return (
                                    <button
                                        key={conv._id}
                                        onClick={() => handleSelectConversation(conv)}
                                        className={`w-full p-4 text-left flex items-start gap-3 transition-colors ${
                                            isActive
                                                ? 'bg-indigo-600/15 border-l-4 border-indigo-500'
                                                : 'hover:bg-slate-800/40'
                                        }`}
                                    >
                                        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 text-white flex items-center justify-center font-bold text-sm shrink-0 shadow-md">
                                            {recipient?.name ? recipient.name.charAt(0).toUpperCase() : 'U'}
                                        </div>

                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center justify-between gap-1 mb-1">
                                                <span className="font-semibold text-sm text-slate-200 truncate">
                                                    {recipient?.name || 'User'}
                                                </span>
                                                {getRoleBadge(recipient?.role)}
                                            </div>
                                            <p className="text-xs text-slate-400 truncate">
                                                {conv.lastMessage?.text || 'Started a conversation'}
                                            </p>
                                        </div>

                                        {conv.unreadCount > 0 && (
                                            <span className="w-5 h-5 rounded-full bg-indigo-500 text-white font-bold text-[10px] flex items-center justify-center shrink-0 shadow-md">
                                                {conv.unreadCount}
                                            </span>
                                        )}
                                    </button>
                                );
                            })
                        )}
                    </div>
                </div>

                {/* Right Panel: Chat Thread Viewport */}
                <div className="flex-1 h-full">
                    <ChatThread
                        conversation={activeConversation}
                        messages={messages}
                        currentUser={user}
                        onSendMessage={handleSendMessage}
                        sending={sending}
                    />
                </div>
            </main>

            {/* New Conversation Contact Picker Modal */}
            {isNewChatModalOpen && (
                <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl">
                        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                            <h3 className="text-base font-bold text-slate-100">Select Contact</h3>
                            <button
                                onClick={() => setIsNewChatModalOpen(false)}
                                className="text-slate-400 hover:text-slate-200"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="max-h-80 overflow-y-auto space-y-2">
                            {loadingContacts ? (
                                <div className="p-6 text-center text-slate-400 flex items-center justify-center gap-2">
                                    <Loader2 size={18} className="animate-spin text-indigo-400" />
                                    <span>Loading contacts...</span>
                                </div>
                            ) : contacts.length === 0 ? (
                                <div className="p-6 text-center text-slate-400 text-xs">
                                    No eligible contacts found for direct messaging.
                                </div>
                            ) : (
                                contacts.map((contact) => (
                                    <button
                                        key={contact._id}
                                        onClick={() => startConversationWithContact(contact)}
                                        className="w-full p-3 rounded-xl bg-slate-800/60 hover:bg-slate-800 text-left flex items-center justify-between transition-colors"
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold text-xs">
                                                {contact.name?.charAt(0).toUpperCase()}
                                            </div>
                                            <div>
                                                <h4 className="text-xs font-semibold text-slate-200">{contact.name}</h4>
                                                <p className="text-[11px] text-slate-400">{contact.email}</p>
                                            </div>
                                        </div>
                                        {getRoleBadge(contact.role)}
                                    </button>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Messages;
