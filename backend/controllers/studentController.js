const Student = require('../models/Student');
const { parseResume } = require('../utils/resumeParser');
const { logSecurityEvent } = require('../utils/auditLogger');

// @desc    Get student profile
// @route   GET /api/students/profile
// @access  Private
const getStudentProfile = async (req, res) => {
    try {
        if (!req.user?._id) {
            return res.status(401).json({ message: 'Not authorized' });
        }

        const student = await Student.findById(req.user._id);

        if (student) {
            res.json(student);
        } else {
            res.status(404).json({ message: 'Student not found' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Update student profile
// @route   PUT /api/students/profile
// @access  Private
const updateStudentProfile = async (req, res) => {
    try {
        if (!req.user?._id) {
            return res.status(401).json({ message: 'Not authorized' });
        }

        const student = await Student.findById(req.user._id);

        if (student) {
            const nextName = req.body.name;
            const nextEmail = req.body.email;
            const nextDepartment = req.body.department;
            const nextResume = req.body.resume;

            let nextCgpa = req.body.cgpa;
            if (typeof nextCgpa === 'string' && nextCgpa.trim() !== '') {
                const parsed = parseFloat(nextCgpa);
                nextCgpa = Number.isFinite(parsed) ? parsed : undefined;
            }

            let nextBacklogs = req.body.backlogs;
            if (typeof nextBacklogs === 'string' && nextBacklogs.trim() !== '') {
                const parsed = parseInt(nextBacklogs, 10);
                nextBacklogs = Number.isInteger(parsed) ? parsed : undefined;
            } else if (typeof nextBacklogs === 'number') {
                nextBacklogs = Number.isInteger(nextBacklogs) ? nextBacklogs : undefined;
            }

            let nextSkills = req.body.skills;
            if (typeof nextSkills === 'string') {
                nextSkills = nextSkills
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean);
            } else if (Array.isArray(nextSkills)) {
                nextSkills = nextSkills.map((s) => String(s).trim()).filter(Boolean);
            } else if (nextSkills !== undefined) {
                nextSkills = undefined;
            }

            if (nextName !== undefined) student.name = nextName || student.name;
            if (nextEmail !== undefined) student.email = nextEmail || student.email;
            if (nextDepartment !== undefined) student.department = nextDepartment || student.department;
            if (nextCgpa !== undefined) student.cgpa = nextCgpa;
            if (nextBacklogs !== undefined) student.backlogs = nextBacklogs;
            if (nextSkills !== undefined) student.skills = nextSkills;
            if (nextResume !== undefined) student.resume = nextResume || '';

            if (req.body.password) {
                student.password = req.body.password;
            }

            const updatedStudent = await student.save();

            // Return the full updated profile so frontend can re-render safely.
            res.json(updatedStudent);
        } else {
            res.status(404).json({ message: 'Student not found' });
        }
    } catch (error) {
        if (error && error.name === 'ValidationError') {
            return res.status(400).json({ message: error.message });
        }
        if (error && error.code === 11000) {
            return res.status(400).json({ message: 'Email already in use' });
        }
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get all students
// @route   GET /api/students
// @access  Private/Admin
const getStudents = async (req, res) => {
    try {
        const students = await Student.find({ role: 'student' });
        res.json(students);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get student profile by ID
// @route   GET /api/students/:id
// @access  Private/Admin
const getStudentById = async (req, res) => {
    try {
        console.log(`GET /api/students/:id called with id: ${req.params.id}`);
        const student = await Student.findById(req.params.id);
        console.log(`Student found: ${student ? student.name : 'null'}`);

        if (student) {
            res.json(student);
        } else {
            res.status(404).json({ message: 'Student not found' });
        }
    } catch (error) {
        console.error(`getStudentById Error: ${error.message}`);
        res.status(500).json({ message: error.message });
    }
};

// @desc    Upload student resume and Mock AI Parse
// @route   PUT /api/students/resume
// @access  Private
const uploadResume = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: 'No file uploaded' });
        }

        const student = await Student.findById(req.user._id);

        if (!student) {
            return res.status(404).json({ message: 'Student not found' });
        }

        student.resume = `/${req.file.path.replace(/\\/g, '/')}`;

        // Real PDF parsing and text extraction pipeline
        const parsedData = await parseResume(req.file.path);

        // Update student skills with newly detected skills
        student.skills = [...new Set([...student.skills, ...parsedData.detectedSkills])];

        const updatedStudent = await student.save();

        // Log the security audit event
        await logSecurityEvent({
            eventType: 'RESUME_UPLOAD',
            req,
            success: true,
            severity: 'LOW',
            metadata: {
                fileName: req.file.originalname,
                fileSize: req.file.size
            }
        });

        res.json({
            message: 'Resume uploaded and parsed successfully',
            student: updatedStudent,
            parsedResume: {
                rawText: parsedData.rawText,
                sections: parsedData.sections,
                detectedSkills: parsedData.detectedSkills
            }
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Export all students to Excel
// @route   GET /api/students/export
// @access  Private/Admin
const exportStudents = async (req, res) => {
    try {
        const ExcelJS = require('exceljs');
        const students = await Student.find({ role: 'student' }).select('-password');

        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Students');

        worksheet.columns = [
            { header: 'Name', key: 'name', width: 25 },
            { header: 'Email', key: 'email', width: 30 },
            { header: 'Department', key: 'department', width: 20 },
            { header: 'CGPA', key: 'cgpa', width: 10 },
            { header: 'Skills', key: 'skills', width: 40 },
        ];

        // Make header row bold
        worksheet.getRow(1).font = { bold: true };

        students.forEach((student) => {
            worksheet.addRow({
                name: student.name,
                email: student.email,
                department: student.department || 'N/A',
                cgpa: student.cgpa || 'N/A',
                skills: student.skills ? student.skills.join(', ') : 'N/A',
            });
        });

        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', 'attachment; filename="students_export.xlsx"');

        await workbook.xlsx.write(res);
        res.end();
    } catch (error) {
        console.error('Export Error:', error);
        res.status(500).json({ message: 'Error exporting students data' });
    }
};

module.exports = { getStudentProfile, updateStudentProfile, getStudents, getStudentById, uploadResume, exportStudents };
