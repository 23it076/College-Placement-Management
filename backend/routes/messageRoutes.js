const express = require('express');
const router = express.Router();
const {
    getConversations,
    getMessagesByConversation,
    sendMessage,
    getEligibleContacts,
} = require('../controllers/messageController');
const { protect } = require('../middleware/authMiddleware');

// All messaging endpoints require authentication
router.use(protect);

router.get('/conversations', getConversations);
router.get('/contacts', getEligibleContacts);
router.get('/:conversationId', getMessagesByConversation);
router.post('/send', sendMessage);

module.exports = router;
