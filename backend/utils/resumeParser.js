const fs = require('fs');
const pdf = require('pdf-parse');

const COMMON_SKILLS = [
    'javascript', 'python', 'java', 'c++', 'c#', 'ruby', 'php', 'swift', 'go', 'rust',
    'react', 'angular', 'vue', 'node.js', 'express', 'django', 'flask', 'spring boot',
    'mongodb', 'mysql', 'postgresql', 'sqlite', 'redis', 'firebase', 'aws', 'azure',
    'docker', 'kubernetes', 'git', 'github', 'html', 'css', 'sass', 'tailwind', 'bootstrap',
    'typescript', 'machine learning', 'data science', 'deep learning', 'sql', 'nosql',
    'problem solving', 'teamwork', 'communication'
];

const SKILL_CASING_MAP = {
    'javascript': 'JavaScript',
    'python': 'Python',
    'java': 'Java',
    'c++': 'C++',
    'c#': 'C#',
    'ruby': 'Ruby',
    'php': 'PHP',
    'swift': 'Swift',
    'go': 'Go',
    'rust': 'Rust',
    'react': 'React',
    'angular': 'Angular',
    'vue': 'Vue',
    'node.js': 'Node.js',
    'express': 'Express',
    'django': 'Django',
    'flask': 'Flask',
    'spring boot': 'Spring Boot',
    'mongodb': 'MongoDB',
    'mysql': 'MySQL',
    'postgresql': 'PostgreSQL',
    'sqlite': 'SQLite',
    'redis': 'Redis',
    'firebase': 'Firebase',
    'aws': 'AWS',
    'azure': 'Azure',
    'docker': 'Docker',
    'kubernetes': 'Kubernetes',
    'git': 'Git',
    'github': 'GitHub',
    'html': 'HTML',
    'css': 'CSS',
    'sass': 'Sass',
    'tailwind': 'Tailwind CSS',
    'bootstrap': 'Bootstrap',
    'typescript': 'TypeScript',
    'machine learning': 'Machine Learning',
    'data science': 'Data Science',
    'deep learning': 'Deep Learning',
    'sql': 'SQL',
    'nosql': 'NoSQL',
    'problem solving': 'Problem Solving',
    'teamwork': 'Teamwork',
    'communication': 'Communication'
};

const extractRawText = async (filePath) => {
    if (!fs.existsSync(filePath)) {
        throw new Error(`File not found: ${filePath}`);
    }
    const dataBuffer = fs.readFileSync(filePath);
    const uint8Array = new Uint8Array(dataBuffer);
    const parser = new pdf.PDFParse(uint8Array);
    const result = await parser.getText();
    return result.text || '';
};

/**
 * Splits extracted resume text into logical sections based on headers.
 * @param {string} text - Raw extracted text.
 * @returns {Object} Extracted sections.
 */
const extractSections = (text) => {
    const sections = {
        education: '',
        skills: '',
        projects: '',
        experience: '',
        other: ''
    };

    // Header patterns
    const headerRegexes = {
        education: /(?:education|academic\s+background|academic\s+profile|qualifications)/i,
        skills: /(?:skills|technical\s+skills|key\s+skills|core\s+competencies|technologies|programming\s+languages)/i,
        projects: /(?:projects|academic\s+projects|key\s+projects|personal\s+projects)/i,
        experience: /(?:experience|work\s+experience|professional\s+experience|employment\s+history|internships)/i
    };

    // Find indices of matches
    const matches = [];
    for (const [key, regex] of Object.entries(headerRegexes)) {
        const match = regex.exec(text);
        if (match) {
            matches.push({
                key,
                index: match.index,
                length: match[0].length
            });
        }
    }

    // Sort by starting index
    matches.sort((a, b) => a.index - b.index);

    if (matches.length === 0) {
        sections.other = text.trim();
        return sections;
    }

    // Intro section
    sections.other = text.substring(0, matches[0].index).trim();

    // Fill each section
    for (let i = 0; i < matches.length; i++) {
        const current = matches[i];
        const next = matches[i + 1];
        
        const start = current.index + current.length;
        const end = next ? next.index : text.length;
        
        sections[current.key] = text.substring(start, end).trim();
    }

    return sections;
};

/**
 * Scans text for matching predefined industry skills.
 * @param {string} text - Raw text.
 * @returns {Array<string>} List of matching formatted skills.
 */
const extractSkills = (text) => {
    const textLower = text.toLowerCase();
    const foundSkills = [];

    for (const skill of COMMON_SKILLS) {
        const escapedSkill = skill.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
        let regex;

        if (escapedSkill.endsWith('+') || escapedSkill.endsWith('#') || escapedSkill.includes('.')) {
            // For skills with symbols/dots, look for boundaries or punctuation/whitespace
            regex = new RegExp(`(?:^|\\s|[,;.:()\\/\\-@])(${escapedSkill})(?:$|\\s|[,;.:()\\/\\-@])`, 'i');
        } else {
            regex = new RegExp(`\\b${escapedSkill}\\b`, 'i');
        }

        if (regex.test(textLower)) {
            foundSkills.push(SKILL_CASING_MAP[skill] || skill);
        }
    }

    return [...new Set(foundSkills)];
};

/**
 * Main parser pipeline.
 * @param {string} filePath - Absolute path to PDF file.
 * @returns {Promise<Object>} Structured parsed resume details.
 */
const parseResume = async (filePath) => {
    const rawText = await extractRawText(filePath);
    const sections = extractSections(rawText);
    const detectedSkills = extractSkills(rawText);

    return {
        rawText,
        sections,
        detectedSkills
    };
};

module.exports = {
    extractRawText,
    extractSections,
    extractSkills,
    parseResume
};
