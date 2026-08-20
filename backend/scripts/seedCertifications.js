const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const Certification = require('../models/Certification');

const certifications = [
    // Cloud Architect / DevOps
    {
        name: 'AWS Certified Cloud Practitioner',
        provider: 'AWS',
        targetRole: 'Cloud Architect',
        skillsCovered: ['AWS', 'Cloud Computing', 'Linux'],
        difficulty: 'Beginner',
        estimatedHours: 20,
        isFree: false,
        officialUrl: 'https://aws.amazon.com/certification/certified-cloud-practitioner/'
    },
    {
        name: 'AWS Certified Solutions Architect - Associate',
        provider: 'AWS',
        targetRole: 'Cloud Architect',
        skillsCovered: ['AWS', 'Solutions Architecture', 'Cloud Infrastructure', 'Git'],
        difficulty: 'Intermediate',
        estimatedHours: 40,
        isFree: false,
        officialUrl: 'https://aws.amazon.com/certification/certified-solutions-architect-associate/'
    },
    {
        name: 'Google Cloud Digital Leader',
        provider: 'Google',
        targetRole: 'Cloud Architect',
        skillsCovered: ['Azure', 'AWS', 'Cloud Computing'],
        difficulty: 'Beginner',
        estimatedHours: 15,
        isFree: false,
        officialUrl: 'https://cloud.google.com/learn/certifications/cloud-digital-leader'
    },
    // DevOps Engineer
    {
        name: 'Docker Certified Associate',
        provider: 'Docker',
        targetRole: 'DevOps Engineer',
        skillsCovered: ['Docker', 'Containers', 'Git'],
        difficulty: 'Intermediate',
        estimatedHours: 30,
        isFree: false,
        officialUrl: 'https://www.docker.com/products/docker-desktop'
    },
    {
        name: 'Certified Kubernetes Administrator (CKA)',
        provider: 'CNCF',
        targetRole: 'DevOps Engineer',
        skillsCovered: ['Kubernetes', 'Docker', 'AWS', 'Linux', 'Git'],
        difficulty: 'Advanced',
        estimatedHours: 60,
        isFree: false,
        officialUrl: 'https://training.linuxfoundation.org/certification/certified-kubernetes-administrator-cka/'
    },
    // Frontend Developer
    {
        name: 'Meta Front-End Developer Professional Certificate',
        provider: 'Coursera',
        targetRole: 'Frontend Developer',
        skillsCovered: ['HTML', 'CSS', 'JavaScript', 'React', 'TypeScript', 'Git'],
        difficulty: 'Beginner',
        estimatedHours: 120,
        isFree: false,
        officialUrl: 'https://www.coursera.org/professional-certificates/meta-front-end-developer'
    },
    {
        name: 'Responsive Web Design Certification',
        provider: 'FreeCodeCamp',
        targetRole: 'Frontend Developer',
        skillsCovered: ['HTML', 'CSS', 'Tailwind CSS'],
        difficulty: 'Beginner',
        estimatedHours: 300,
        isFree: true,
        officialUrl: 'https://www.freecodecamp.org/learn/responsive-web-design/'
    },
    // Software Engineer
    {
        name: 'JavaScript Algorithms and Data Structures',
        provider: 'FreeCodeCamp',
        targetRole: 'Software Engineer',
        skillsCovered: ['JavaScript', 'Git', 'SQL', 'Python'],
        difficulty: 'Beginner',
        estimatedHours: 300,
        isFree: true,
        officialUrl: 'https://www.freecodecamp.org/learn/javascript-algorithms-and-data-structures-v8/'
    },
    {
        name: 'IBM Full Stack Software Developer Professional Certificate',
        provider: 'Coursera',
        targetRole: 'Software Engineer',
        skillsCovered: ['Node.js', 'Express', 'MongoDB', 'HTML', 'CSS', 'JavaScript', 'Docker', 'Git', 'SQL'],
        difficulty: 'Intermediate',
        estimatedHours: 180,
        isFree: false,
        officialUrl: 'https://www.coursera.org/professional-certificates/ibm-full-stack-cloud-developer'
    },
    // Backend Developer
    {
        name: 'Node.js Developer Course',
        provider: 'Coursera',
        targetRole: 'Backend Developer',
        skillsCovered: ['Node.js', 'Express', 'MongoDB', 'SQL', 'Git', 'Docker'],
        difficulty: 'Intermediate',
        estimatedHours: 40,
        isFree: false,
        officialUrl: 'https://www.coursera.org/'
    },
    // Data Scientist
    {
        name: 'Google Data Analytics Professional Certificate',
        provider: 'Coursera',
        targetRole: 'Data Scientist',
        skillsCovered: ['Python', 'SQL', 'Data Science'],
        difficulty: 'Beginner',
        estimatedHours: 180,
        isFree: false,
        officialUrl: 'https://www.coursera.org/professional-certificates/google-data-analytics'
    },
    {
        name: 'Scientific Computing with Python',
        provider: 'FreeCodeCamp',
        targetRole: 'Data Scientist',
        skillsCovered: ['Python', 'Machine Learning', 'Data Science'],
        difficulty: 'Beginner',
        estimatedHours: 300,
        isFree: true,
        officialUrl: 'https://www.freecodecamp.org/learn/scientific-computing-with-python/'
    },
    {
        name: 'Data Science for Engineers',
        provider: 'NPTEL',
        targetRole: 'Data Scientist',
        skillsCovered: ['Python', 'SQL', 'Machine Learning', 'Data Science'],
        difficulty: 'Intermediate',
        estimatedHours: 40,
        isFree: true,
        officialUrl: 'https://onlinecourses.nptel.ac.in/'
    }
];

const seedData = async () => {
    try {
        console.log('Connecting to MongoDB...');
        await mongoose.connect(process.env.MONGO_URI);
        console.log('Connected.');

        console.log('Clearing existing certifications...');
        await Certification.deleteMany();
        console.log('Cleared.');

        console.log('Seeding certifications...');
        await Certification.insertMany(certifications);
        console.log(`Seeded ${certifications.length} certifications successfully.`);

        await mongoose.connection.close();
        console.log('Database connection closed.');
        process.exit(0);
    } catch (err) {
        console.error('Error seeding data:', err);
        process.exit(1);
    }
};

seedData();
