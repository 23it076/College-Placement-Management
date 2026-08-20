const express = require('express');
const router = express.Router();
const { 
    createAnnouncement, 
    getAnnouncements, 
    markAsRead 
} = require('../controllers/announcementController');
const { protect, admin } = require('../middleware/authMiddleware');

// @route   POST /api/announcements
// @desc    Create announcement (Admin only)
router.post('/', protect, admin, createAnnouncement);

// @route   GET /api/announcements
// @desc    Get eligible announcements (Students get targeted list, Admins get all)
router.get('/', protect, getAnnouncements);

// @route   PUT /api/announcements/:id/read
// @desc    Mark announcement as read (Student only)
router.put('/:id/read', protect, markAsRead);

module.exports = router;
