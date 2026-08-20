const Announcement = require('../models/Announcement');
const Student = require('../models/Student');

// @desc    Create a new announcement
// @route   POST /api/announcements
// @access  Private (Admin/Superadmin)
exports.createAnnouncement = async (req, res) => {
    try {
        const { title, content, priority, targetBranches, targetBatch, minCgpa, expiresAt, attachmentUrl } = req.body;

        if (!title || !content) {
            return res.status(400).json({
                success: false,
                message: 'Please provide a title and content for the announcement',
            });
        }

        const announcement = await Announcement.create({
            title,
            content,
            priority,
            targetBranches: targetBranches || [],
            targetBatch,
            minCgpa,
            expiresAt,
            attachmentUrl,
            creatorId: req.user.id,
        });

        return res.status(201).json({
            success: true,
            data: announcement,
        });
    } catch (err) {
        console.error('Error creating announcement:', err);
        return res.status(500).json({
            success: false,
            message: 'Server error occurred during announcement creation',
        });
    }
};

// @desc    Get announcements (filtered for students, all for admins)
// @route   GET /api/announcements
// @access  Private (Student/Admin/Superadmin)
exports.getAnnouncements = async (req, res) => {
    try {
        const isAdmin = req.user.role === 'admin' || req.user.role === 'superadmin';

        if (isAdmin) {
            // Admins see all announcements
            const announcements = await Announcement.find()
                .sort({ createdAt: -1 })
                .populate('creatorId', 'name email');
            return res.status(200).json({
                success: true,
                count: announcements.length,
                data: announcements,
            });
        }

        // Students see only active and targeted announcements
        const student = await Student.findById(req.user.id);
        if (!student) {
            return res.status(404).json({
                success: false,
                message: 'Student profile not found',
            });
        }

        const now = new Date();
        const query = {
            $and: [
                // Active check: Not expired
                {
                    $or: [
                        { expiresAt: { $exists: false } },
                        { expiresAt: null },
                        { expiresAt: { $gt: now } }
                    ]
                },
                // Branch check
                {
                    $or: [
                        { targetBranches: { $exists: false } },
                        { targetBranches: { $size: 0 } },
                        { targetBranches: student.department }
                    ]
                },
                // Batch check
                {
                    $or: [
                        { targetBatch: { $exists: false } },
                        { targetBatch: null },
                        { targetBatch: student.batch }
                    ]
                },
                // CGPA check
                {
                    $or: [
                        { minCgpa: { $exists: false } },
                        { minCgpa: null },
                        { minCgpa: { $lte: student.cgpa } }
                    ]
                }
            ]
        };

        const announcements = await Announcement.find(query)
            .sort({ createdAt: -1 })
            .populate('creatorId', 'name email');

        return res.status(200).json({
            success: true,
            count: announcements.length,
            data: announcements,
        });
    } catch (err) {
        console.error('Error fetching announcements:', err);
        return res.status(500).json({
            success: false,
            message: 'Server error occurred during fetching announcements',
        });
    }
};

// @desc    Mark announcement as read by a student
// @route   PUT /api/announcements/:id/read
// @access  Private (Student)
exports.markAsRead = async (req, res) => {
    try {
        const announcement = await Announcement.findById(req.id || req.params.id);

        if (!announcement) {
            return res.status(404).json({
                success: false,
                message: 'Announcement not found',
            });
        }

        // Only students can mark as read
        if (req.user.role !== 'student') {
            return res.status(403).json({
                success: false,
                message: 'Only student accounts can mark announcements as read',
            });
        }

        // Add user ID to readBy array if not already present
        if (!announcement.readBy.includes(req.user.id)) {
            announcement.readBy.push(req.user.id);
            await announcement.save();
        }

        return res.status(200).json({
            success: true,
            data: announcement,
        });
    } catch (err) {
        console.error('Error marking announcement as read:', err);
        return res.status(500).json({
            success: false,
            message: 'Server error occurred while marking announcement as read',
        });
    }
};
