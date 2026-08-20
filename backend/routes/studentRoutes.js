const express = require('express');
const router = express.Router();
const {
    getStudentProfile,
    updateStudentProfile,
    getStudents,
    getStudentById,
    exportStudents,
} = require('../controllers/studentController');
const { protect, admin } = require('../middleware/authMiddleware');

const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadDir = path.join(__dirname, '../uploads/resumes');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination(req, file, cb) {
        cb(null, 'uploads/resumes/');
    },
    filename(req, file, cb) {
        cb(null, `${req.user._id}-resume-${Date.now()}${path.extname(file.originalname)}`);
    },
});

const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
});

console.log('Routes: getStudentById type:', typeof getStudentById);

router
    .route('/profile')
    .get(protect, getStudentProfile)
    .put(protect, updateStudentProfile);

router.put('/resume', protect, (req, res, next) => {
    upload.single('resume')(req, res, function (err) {
        if (err) {
            let message = err.message;
            if (err.code === 'LIMIT_FILE_SIZE') {
                message = 'File size limit exceeded. Max limit is 5MB.';
            }
            return res.status(400).json({ message });
        }

        if (!req.file) {
            return res.status(400).json({ message: 'No file uploaded' });
        }

        const fileExt = path.extname(req.file.originalname).toLowerCase();
        if (req.file.mimetype !== 'application/pdf' || fileExt !== '.pdf') {
            // Delete invalid non-PDF file from disk
            if (fs.existsSync(req.file.path)) {
                try {
                    fs.unlinkSync(req.file.path);
                } catch (unlinkErr) {
                    console.error('Failed to delete invalid resume file:', unlinkErr.message);
                }
            }
            return res.status(400).json({ message: 'Only PDFs are allowed' });
        }

        // Delegate to the controller
        const { uploadResume } = require('../controllers/studentController');
        uploadResume(req, res, next).catch(next);
    });
});

// Export Students (MUST be before /:id and / to avoid collision if they use router.use/etc)
router.get('/export', protect, admin, exportStudents);

router.route('/').get(protect, admin, getStudents);
router.route('/:id').get(protect, admin, getStudentById);

module.exports = router;
