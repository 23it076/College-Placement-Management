/**
 * Standard required skill lists for core technical target roles.
 * Skill casings match the outputs of the resume text parser SKILL_CASING_MAP keys.
 */
const ROLE_REQUIREMENTS = {
    'Software Engineer': [
        'Java', 
        'C++', 
        'Python', 
        'Git', 
        'SQL'
    ],
    'Frontend Developer': [
        'HTML', 
        'CSS', 
        'JavaScript', 
        'React', 
        'TypeScript', 
        'Git', 
        'Tailwind CSS'
    ],
    'Backend Developer': [
        'Node.js', 
        'Express', 
        'MongoDB', 
        'SQL', 
        'Git', 
        'Docker'
    ],
    'DevOps Engineer': [
        'Docker', 
        'Kubernetes', 
        'AWS', 
        'Linux', 
        'Git'
    ],
    'Data Scientist': [
        'Python', 
        'SQL', 
        'Machine Learning', 
        'Data Science'
    ],
    'Cloud Architect': [
        'AWS', 
        'Azure', 
        'Git', 
        'Linux'
    ]
};

module.exports = ROLE_REQUIREMENTS;
