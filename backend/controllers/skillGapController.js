const Certification = require('../models/Certification');
const Student = require('../models/Student');
const ROLE_REQUIREMENTS = require('../services/skills/roleRequirements');

// @desc    Perform skill gap analysis and certification recommendations
// @route   POST /api/skills/gap-analysis
// @access  Private (Student)
exports.analyzeSkillGap = async (req, res) => {
    try {
        const { targetRole } = req.body;

        // 1. Validation
        if (!targetRole) {
            return res.status(400).json({
                success: false,
                message: 'Please provide a targetRole in request body',
            });
        }

        const requiredSkills = ROLE_REQUIREMENTS[targetRole];
        if (!requiredSkills) {
            return res.status(400).json({
                success: false,
                message: `Invalid target role. Choose from: ${Object.keys(ROLE_REQUIREMENTS).join(', ')}`,
            });
        }

        // 2. Fetch Student Profile
        const student = await Student.findById(req.user.id);
        if (!student) {
            return res.status(404).json({
                success: false,
                message: 'Student profile not found',
            });
        }

        // 3. Compute Skill Gap Delta (Case-Insensitive check)
        const currentSkills = student.skills || [];
        const currentSkillsLower = currentSkills.map(s => s.toLowerCase());

        const missingSkills = requiredSkills.filter(reqSkill => {
            return !currentSkillsLower.includes(reqSkill.toLowerCase());
        });

        // 4. Match Certifications covering missing skills
        let recommendations = [];
        if (missingSkills.length > 0) {
            // Find certifications matching the targetRole and containing at least one of the missing skills
            // Since skillsCovered might be cased slightly differently, we construct a case-insensitive regex query
            const missingRegexes = missingSkills.map(skill => new RegExp(`^${skill.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')}$`, 'i'));

            recommendations = await Certification.find({
                targetRole,
                skillsCovered: { $in: missingRegexes }
            }).sort({ estimatedHours: 1 });
        } else {
            // No gaps! Recommend advanced certifications matching targetRole generally
            recommendations = await Certification.find({ targetRole }).sort({ difficulty: -1 });
        }

        // 5. Respond
        return res.status(200).json({
            success: true,
            targetRole,
            requiredSkills,
            currentSkills,
            missingSkills,
            recommendations,
        });
    } catch (err) {
        console.error('Error in analyzeSkillGap:', err);
        return res.status(500).json({
            success: false,
            message: 'Server error occurred during skill gap analysis',
        });
    }
};
