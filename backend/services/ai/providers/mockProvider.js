const { extractSkills, extractSections } = require('../../../utils/resumeParser');

/**
 * Fallback Mock AI Provider for resume analysis.
 * Uses advanced heuristics and structural checks to generate deterministic
 * and helpful feedback without making external network calls.
 */
const analyzeResume = async (resumeText) => {
    // 1. Extract skills and sections
    const detectedSkills = extractSkills(resumeText);
    const sections = extractSections(resumeText);

    // 2. Formatting Score: Base is 100. Deduct for missing standard sections or low text length.
    let formattingScore = 100;
    const weaknesses = [];
    const ATSImprovementTips = [];
    const strengths = [];

    if (!sections.education || sections.education.length < 15) {
        formattingScore -= 20;
        weaknesses.push('Education section is incomplete or missing.');
        ATSImprovementTips.push('Add academic background details including degree, graduation year, and college.');
    } else {
        strengths.push('Includes clear educational background.');
    }

    if (!sections.skills || sections.skills.length < 15) {
        formattingScore -= 20;
        weaknesses.push('Technical skills list is either not structured or missing.');
        ATSImprovementTips.push('Create a dedicated "Skills" section highlighting core technical tools.');
    } else {
        strengths.push('Dedicated skills section makes credentials easily scanable.');
    }

    if (!sections.projects || sections.projects.length < 25) {
        formattingScore -= 20;
        weaknesses.push('Lacks detailed project implementations or descriptions.');
        ATSImprovementTips.push('Incorporate 2-3 academic or personal projects showing applied learning.');
    } else {
        strengths.push('Highlights practical project accomplishments.');
    }

    if (!sections.experience || sections.experience.length < 25) {
        formattingScore -= 20;
        weaknesses.push('Work experience or internship details are missing.');
        ATSImprovementTips.push('Add volunteer roles, student club leadership, or internship experience to build authority.');
    } else {
        strengths.push('Highlights professional experience or internship history.');
    }

    // Deduct for extremely short resumes
    if (resumeText.trim().length < 200) {
        formattingScore = Math.max(20, formattingScore - 30);
        weaknesses.push('Resume content is extremely brief.');
        ATSImprovementTips.push('Elaborate on course work, projects, and skills to optimize keyword volume.');
    }

    // 3. Skill Match Score: Scale based on number of detected keywords
    const skillCount = detectedSkills.length;
    let skillMatchScore = 0;
    if (skillCount > 0) {
        skillMatchScore = Math.min(100, Math.round(30 + skillCount * 10)); // 30 base + 10 points per skill
    }

    if (skillCount >= 5) {
        strengths.push(`Strong keyword matching with ${skillCount} detected industry skills.`);
    } else if (skillCount > 0) {
        weaknesses.push('Limited number of technical keywords detected.');
        ATSImprovementTips.push('Incorporate more industry keywords (e.g. React, SQL, Python, Git) to clear ATS screeners.');
    } else {
        weaknesses.push('Zero common technical keywords detected.');
        ATSImprovementTips.push('Incorporate standard technical keywords relevant to target IT/CS roles.');
    }

    // 4. Overall Score: Average of formatting and skill match scores
    const overallScore = Math.round((formattingScore + skillMatchScore) / 2);

    // Enforce 2-4 items on lists, and supply defaults if lists are too short
    if (strengths.length < 2) {
        strengths.push('Layout uses standard section structure.');
        strengths.push('Plain text is clear and readable for ATS scanners.');
    }
    if (weaknesses.length < 2) {
        weaknesses.push('Bullet points could use stronger action verbs.');
        weaknesses.push('Resume could benefit from more quantitative metrics.');
    }
    if (ATSImprovementTips.length < 2) {
        ATSImprovementTips.push('Ensure your layout is single-column to prevent parsing confusion.');
        ATSImprovementTips.push('Begin each bullet point with a strong action verb (e.g., Developed, Designed).');
    }

    // Cap sizes to max 4 to avoid overly long responses
    const finalStrengths = strengths.slice(0, 4);
    const finalWeaknesses = weaknesses.slice(0, 4);
    const finalTips = ATSImprovementTips.slice(0, 4);

    return {
        overallScore: Math.max(10, Math.min(100, overallScore)),
        formattingScore: Math.max(10, Math.min(100, formattingScore)),
        skillMatchScore: Math.max(0, Math.min(100, skillMatchScore)),
        detectedSkills,
        strengths: finalStrengths,
        weaknesses: finalWeaknesses,
        ATSImprovementTips: finalTips
    };
};

module.exports = {
    analyzeResume
};
