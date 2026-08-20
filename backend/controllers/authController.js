const Student = require('../models/Student');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { logSecurityEvent } = require('../utils/auditLogger');

// @desc    Register a new student/admin
// @route   POST /api/auth/signup
// @access  Public
const registerUser = async (req, res) => {
    const { name, email, password, department, cgpa, skills, resume, role } = req.body;

    // Basic validation
    if (!name || !email || !password || !department || cgpa === undefined) {
        return res.status(400).json({ message: 'Please provide all required fields' });
    }

    try {
        // Enforce role restrictions
        if (role === 'admin' || role === 'superadmin') {
            if (!req.user || req.user.role !== 'superadmin') {
                logSecurityEvent({
                    eventType: 'ROLE_ACCESS_DENIED',
                    req,
                    actorEmail: email,
                    success: false,
                    severity: 'HIGH',
                    metadata: { attemptedRole: role, reason: 'Unauthorized admin creation attempt' }
                });
                return res.status(403).json({ message: 'Only a superadmin can create an admin or superadmin account' });
            }
        }

        const userExists = await Student.findOne({ email });

        if (userExists) {
            return res.status(400).json({ message: 'User already exists' });
        }

        const user = await Student.create({
            name,
            email,
            password,
            department,
            cgpa,
            skills: Array.isArray(skills) ? skills : [],
            resume: resume || '',
            role: role || 'student'
        });

        if (user) {
            logSecurityEvent({
                eventType: 'USER_REGISTERED',
                req,
                actor: user,
                severity: 'LOW',
                metadata: { registeredRole: user.role }
            });

            res.status(201).json({
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                token: generateToken(user._id, user.role),
            });
        } else {
            res.status(400).json({ message: 'Invalid user data' });
        }
    } catch (error) {
        console.error('Signup Error:', error);
        res.status(500).json({ message: error.message || 'Server error during registration' });
    }
};

// @desc    Auth user & get token
// @route   POST /api/auth/login
// @access  Public
const authUser = async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password || typeof email !== 'string' || typeof password !== 'string') {
        return res.status(400).json({ message: 'Please provide valid string credentials for email and password' });
    }

    try {
        const user = await Student.findOne({ email }).select('+password');

        if (user && (await user.matchPassword(password))) {
            logSecurityEvent({
                eventType: 'LOGIN_SUCCESS',
                req,
                actor: user,
                severity: 'LOW',
            });

            res.json({
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                isFirstLogin: user.isFirstLogin,
                token: generateToken(user._id, user.role),
            });
        } else {
            logSecurityEvent({
                eventType: 'LOGIN_FAILURE',
                req,
                actorEmail: email,
                success: false,
                severity: 'MEDIUM',
            });

            res.status(401).json({ message: 'Invalid email or password' });
        }
    } catch (error) {
        console.error('Login Error:', error);
        res.status(500).json({ message: error.message || 'Server error during login' });
    }
};

const generateToken = (id, role) => {
    return jwt.sign({ id, role }, process.env.JWT_SECRET, {
        expiresIn: '30d',
    });
};

// @desc    Change Password
// @route   PUT /api/auth/change-password
// @access  Private
const changePassword = async (req, res) => {
    const { newPassword } = req.body;

    if (!newPassword || newPassword.length < 6) {
        return res.status(400).json({ message: 'Password must be at least 6 characters long' });
    }

    try {
        const user = await Student.findById(req.user._id).select('+password');
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        user.password = newPassword;
        user.isFirstLogin = false; // Flag that password has been changed
        await user.save();

        logSecurityEvent({
            eventType: 'PASSWORD_CHANGE',
            req,
            actor: user,
            severity: 'MEDIUM',
        });

        res.json({ message: 'Password updated successfully' });
    } catch (error) {
        console.error('Change Password Error:', error);
        res.status(500).json({ message: 'Server error updating password' });
    }
};

module.exports = { registerUser, authUser, changePassword };
