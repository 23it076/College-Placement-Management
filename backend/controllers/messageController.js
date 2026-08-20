const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const Student = require('../models/Student');
const Application = require('../models/Application');
const { logSecurityEvent } = require('../utils/auditLogger');

/**
 * Helper to verify authorization between two users for peer messaging
 */
const verifyMessagingAuthorization = async (sender, recipientId) => {
    const recipient = await Student.findById(recipientId).select('-password');
    if (!recipient) {
        return { allowed: false, status: 404, message: 'Recipient user not found', recipient: null };
    }

    const senderRole = sender.role;
    const recipientRole = recipient.role;

    // Rule 1: Admins and Superadmins can message anyone, and anyone can message Admins / Superadmins
    if (['admin', 'superadmin'].includes(senderRole) || ['admin', 'superadmin'].includes(recipientRole)) {
        return { allowed: true, recipient };
    }

    // Rule 2: HRs can message other HRs
    if (senderRole === 'hr' && recipientRole === 'hr') {
        return { allowed: true, recipient };
    }

    // Rule 3: Student <-> HR messaging requires an active Application between Student and HR's Company
    if ((senderRole === 'student' && recipientRole === 'hr') || (senderRole === 'hr' && recipientRole === 'student')) {
        const studentId = senderRole === 'student' ? sender._id : recipient._id;
        const hrUser = senderRole === 'hr' ? sender : recipient;

        if (!hrUser.companyId) {
            return {
                allowed: false,
                status: 403,
                message: 'HR representative is not assigned to a valid company',
                recipient,
            };
        }

        const applicationExists = await Application.findOne({
            student: studentId,
            company: hrUser.companyId,
        });

        if (!applicationExists) {
            return {
                allowed: false,
                status: 403,
                message: 'Messaging is restricted to companies you have submitted an application for',
                recipient,
            };
        }

        return { allowed: true, recipient };
    }

    // Rule 4: Student-to-Student direct peer messaging is disallowed
    return {
        allowed: false,
        status: 403,
        message: 'Direct messaging between these user roles is forbidden',
        recipient,
    };
};

/**
 * @desc    Get user conversations
 * @route   GET /api/messages/conversations
 * @access  Private
 */
const getConversations = async (req, res, next) => {
    try {
        const currentUserId = req.user._id;

        const conversations = await Conversation.find({
            participants: currentUserId,
        })
            .populate('participants', 'name email role department companyId')
            .populate({
                path: 'lastMessage',
                populate: {
                    path: 'sender',
                    select: 'name email role',
                },
            })
            .sort({ lastMessageAt: -1, updatedAt: -1 });

        // Calculate unread count for each conversation thread
        const enrichedConversations = await Promise.all(
            conversations.map(async (conv) => {
                const unreadCount = await Message.countDocuments({
                    conversation: conv._id,
                    recipient: currentUserId,
                    read: false,
                });

                return {
                    ...conv.toObject(),
                    unreadCount,
                };
            })
        );

        res.status(200).json(enrichedConversations);
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Get message history for a conversation
 * @route   GET /api/messages/:conversationId
 * @access  Private
 */
const getMessagesByConversation = async (req, res, next) => {
    try {
        const { conversationId } = req.params;
        const currentUserId = req.user._id;

        const conversation = await Conversation.findById(conversationId).populate(
            'participants',
            'name email role department companyId'
        );

        if (!conversation) {
            return res.status(404).json({ message: 'Conversation thread not found' });
        }

        const isParticipant = conversation.participants.some(
            (p) => p._id.toString() === currentUserId.toString()
        );

        if (!isParticipant) {
            logSecurityEvent({
                eventType: 'ROLE_ACCESS_DENIED',
                req,
                success: false,
                severity: 'HIGH',
                metadata: { reason: 'User attempted to access conversation thread they are not part of', conversationId },
            });
            return res.status(403).json({ message: 'Not authorized to access this conversation' });
        }

        // Mark unread messages sent to current user in this thread as read
        await Message.updateMany(
            { conversation: conversationId, recipient: currentUserId, read: false },
            { $set: { read: true, readAt: new Date() } }
        );

        const messages = await Message.find({ conversation: conversationId })
            .populate('sender', 'name email role')
            .populate('recipient', 'name email role')
            .sort({ createdAt: 1 });

        res.status(200).json({
            conversation,
            messages,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Send a message (creates conversation if none exists)
 * @route   POST /api/messages/send
 * @access  Private
 */
const sendMessage = async (req, res, next) => {
    try {
        const { recipientId, text, conversationId } = req.body;
        const sender = req.user;

        if (!recipientId || !text || text.trim() === '') {
            return res.status(400).json({ message: 'Recipient ID and non-empty message text are required' });
        }

        if (sender._id.toString() === recipientId.toString()) {
            return res.status(400).json({ message: 'Cannot send a message to yourself' });
        }

        // Check authorization
        const authCheck = await verifyMessagingAuthorization(sender, recipientId);
        if (!authCheck.allowed) {
            logSecurityEvent({
                eventType: 'ROLE_ACCESS_DENIED',
                req,
                success: false,
                severity: 'MEDIUM',
                metadata: {
                    reason: 'Unauthorized messaging attempt',
                    senderId: sender._id,
                    recipientId,
                    authMessage: authCheck.message,
                },
            });
            return res.status(authCheck.status).json({ message: authCheck.message });
        }

        let conversation;

        if (conversationId) {
            conversation = await Conversation.findById(conversationId);
            if (!conversation) {
                return res.status(404).json({ message: 'Specified conversation not found' });
            }
            const isParticipant = conversation.participants.some(
                (id) => id.toString() === sender._id.toString()
            );
            if (!isParticipant) {
                return res.status(403).json({ message: 'Not authorized for this conversation' });
            }
        } else {
            // Find existing conversation between the two participants
            conversation = await Conversation.findOne({
                participants: { $all: [sender._id, recipientId], $size: 2 },
            });

            if (!conversation) {
                conversation = await Conversation.create({
                    participants: [sender._id, recipientId],
                    lastMessageAt: new Date(),
                });
            }
        }

        const message = await Message.create({
            conversation: conversation._id,
            sender: sender._id,
            recipient: recipientId,
            text: text.trim(),
        });

        // Update conversation's lastMessage reference and timestamp
        conversation.lastMessage = message._id;
        conversation.lastMessageAt = new Date();
        await conversation.save();

        const populatedMessage = await Message.findById(message._id)
            .populate('sender', 'name email role')
            .populate('recipient', 'name email role');

        res.status(201).json({
            message: populatedMessage,
            conversationId: conversation._id,
        });
    } catch (error) {
        next(error);
    }
};

/**
 * @desc    Get contacts eligible for new conversation based on user role
 * @route   GET /api/messages/contacts
 * @access  Private
 */
const getEligibleContacts = async (req, res, next) => {
    try {
        const user = req.user;
        let contacts = [];

        if (user.role === 'student') {
            // Admins & Superadmins
            const admins = await Student.find({ role: { $in: ['admin', 'superadmin'] } }).select('name email role department');
            
            // HRs of companies student applied to
            const applications = await Application.find({ student: user._id }).populate('company');
            const companyIds = applications.map(app => app.company?._id).filter(Boolean);
            const hrs = await Student.find({ role: 'hr', companyId: { $in: companyIds } }).select('name email role department companyId');

            const hrListWithCompany = hrs.map(hr => {
                const appMatch = applications.find(app => app.company?._id?.toString() === hr.companyId?.toString());
                return {
                    ...hr.toObject(),
                    companyName: appMatch?.company?.name || 'Partner Company',
                };
            });

            contacts = [...admins, ...hrListWithCompany];
        } else if (user.role === 'hr') {
            const admins = await Student.find({ role: { $in: ['admin', 'superadmin'] } }).select('name email role department');
            const otherHrs = await Student.find({ role: 'hr', _id: { $ne: user._id } }).select('name email role department companyId');
            
            let studentApplicants = [];
            if (user.companyId) {
                const applications = await Application.find({ company: user.companyId }).populate('student', 'name email role department cgpa');
                studentApplicants = applications.map(app => app.student).filter(Boolean);
            }

            contacts = [...admins, ...otherHrs, ...studentApplicants];
        } else if (['admin', 'superadmin'].includes(user.role)) {
            contacts = await Student.find({ _id: { $ne: user._id } }).select('name email role department companyId');
        }

        res.status(200).json(contacts);
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getConversations,
    getMessagesByConversation,
    sendMessage,
    getEligibleContacts,
    verifyMessagingAuthorization,
};
