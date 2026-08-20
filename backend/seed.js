const mongoose = require('mongoose');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');

// Import all models
const Student = require('./models/Student');
const Company = require('./models/Company');
const Application = require('./models/Application');
const Question = require('./models/Question');
const Assessment = require('./models/Assessment');
const AssessmentAttempt = require('./models/AssessmentAttempt');
const Contest = require('./models/Contest');
const ContestAttempt = require('./models/ContestAttempt');
const PracticeAttempt = require('./models/PracticeAttempt');
const ResumeAnalysis = require('./models/ResumeAnalysis');
const Certification = require('./models/Certification');
const Announcement = require('./models/Announcement');
const Conversation = require('./models/Conversation');
const Message = require('./models/Message');
const SecurityEvent = require('./models/SecurityEvent');

dotenv.config();

// ==========================================
// 1. QUESTION TAXONOMY & VALIDATION SUITE
// ==========================================

const rawQuestions = [
    // -------------------------------------------------------------
    // QUANTITATIVE APTITUDE ('Aptitude')
    // -------------------------------------------------------------
    {
        questionText: 'A train 240 m long passes a pole in 24 seconds. How long will it take to pass a platform 650 m long?',
        options: ['65 seconds', '89 seconds', '100 seconds', '75 seconds'],
        correctOptionIndex: 1,
        explanation: 'Speed of the train = Distance / Time = 240 / 24 = 10 m/s. Total distance to pass platform = Length of train + Length of platform = 240 + 650 = 890 m. Time required = 890 / 10 = 89 seconds.',
        topic: 'Aptitude',
        subtopic: 'Time Speed Distance',
        difficulty: 'Easy',
        marks: 1,
        negativeMarks: 0.25,
        tags: ['Trains', 'Speed', 'Distance']
    },
    {
        questionText: 'A and B together can complete a piece of work in 12 days. B alone can finish it in 30 days. In how many days can A alone finish the work?',
        options: ['18 days', '20 days', '24 days', '22 days'],
        correctOptionIndex: 1,
        explanation: "1 day's work of (A + B) = 1/12. 1 day's work of B = 1/30. 1 day's work of A = 1/12 - 1/30 = (5 - 2)/60 = 3/60 = 1/20. Thus, A alone completes the work in 20 days.",
        topic: 'Aptitude',
        subtopic: 'Time & Work',
        difficulty: 'Easy',
        marks: 1,
        negativeMarks: 0.25,
        tags: ['Work', 'Time', 'Efficiency']
    },
    {
        questionText: 'A sum of money invested at compound interest doubles itself in 4 years. In how many years will it amount to 8 times itself at the same interest rate?',
        options: ['8 years', '12 years', '16 years', '24 years'],
        correctOptionIndex: 1,
        explanation: 'In compound interest, if P becomes 2P in 4 years, then it will become (2)^3 P = 8P in 3 * 4 = 12 years.',
        topic: 'Aptitude',
        subtopic: 'Compound Interest',
        difficulty: 'Medium',
        marks: 1,
        negativeMarks: 0.25,
        tags: ['Interest', 'Compound Interest', 'Finance']
    },
    {
        questionText: 'The average weight of 8 persons increases by 2.5 kg when a new person comes in place of one of them weighing 65 kg. What is the weight of the new person?',
        options: ['75 kg', '80 kg', '85 kg', '90 kg'],
        correctOptionIndex: 2,
        explanation: 'Total increase in weight = 8 * 2.5 kg = 20 kg. Weight of the new person = Replaced weight + Total increase = 65 + 20 = 85 kg.',
        topic: 'Aptitude',
        subtopic: 'Average',
        difficulty: 'Easy',
        marks: 1,
        negativeMarks: 0.25,
        tags: ['Average', 'Replacement']
    },
    {
        questionText: 'A shopkeeper sells an article for ₹840 gaining 20% on the cost price. What was the cost price of the article?',
        options: ['₹680', '₹700', '₹720', '₹750'],
        correctOptionIndex: 1,
        explanation: 'Selling Price (SP) = CP * (1 + Profit%/100) => 840 = CP * 1.20 => CP = 840 / 1.20 = ₹700.',
        topic: 'Aptitude',
        subtopic: 'Profit & Loss',
        difficulty: 'Easy',
        marks: 1,
        negativeMarks: 0.25,
        tags: ['Profit', 'Loss', 'Percentages']
    },
    {
        questionText: 'Two numbers are in the ratio 3 : 5. If 9 is subtracted from each, the new ratio becomes 12 : 23. What is the smaller number?',
        options: ['27', '33', '45', '55'],
        correctOptionIndex: 1,
        explanation: 'Let numbers be 3x and 5x. (3x - 9) / (5x - 9) = 12 / 23. 23(3x - 9) = 12(5x - 9) => 69x - 207 = 60x - 108 => 9x = 99 => x = 11. Smaller number = 3 * 11 = 33.',
        topic: 'Aptitude',
        subtopic: 'Ratio & Proportion',
        difficulty: 'Medium',
        marks: 1,
        negativeMarks: 0.25,
        tags: ['Ratio', 'Proportion', 'Algebra']
    },
    {
        questionText: 'A bag contains 4 red, 5 blue, and 6 green balls. If two balls are drawn at random without replacement, what is the probability that both are green?',
        options: ['1/7', '2/15', '1/5', '3/14'],
        correctOptionIndex: 0,
        explanation: 'Total balls = 4 + 5 + 6 = 15. Total ways to pick 2 balls = 15C2 = (15 * 14) / 2 = 105. Ways to pick 2 green balls = 6C2 = (6 * 5) / 2 = 15. Probability = 15 / 105 = 1 / 7.',
        topic: 'Aptitude',
        subtopic: 'Probability',
        difficulty: 'Medium',
        marks: 1,
        negativeMarks: 0.25,
        tags: ['Probability', 'Combinatorics']
    },
    {
        questionText: 'In how many different ways can the letters of the word "LEADING" be arranged such that the vowels always come together?',
        options: ['360', '480', '720', '5040'],
        correctOptionIndex: 2,
        explanation: 'Vowels in LEADING: E, A, I (3 vowels). Consonants: L, D, N, G (4 consonants). Treat (E, A, I) as 1 entity. Total entities = 4 + 1 = 5, which can be arranged in 5! = 120 ways. The 3 vowels can arrange among themselves in 3! = 6 ways. Total arrangements = 120 * 6 = 720.',
        topic: 'Aptitude',
        subtopic: 'Permutation & Combination',
        difficulty: 'Hard',
        marks: 2,
        negativeMarks: 0.5,
        tags: ['Permutation', 'Vowels', 'Combinatorics']
    },
    {
        questionText: 'A vessel contains 60 litres of milk. 12 litres of milk is taken out and replaced by water. This process is repeated one more time. How much pure milk is left in the vessel?',
        options: ['36.4 litres', '38.4 litres', '40.2 litres', '42.0 litres'],
        correctOptionIndex: 1,
        explanation: 'Formula: Remaining quantity = Initial * (1 - x/V)^n. Here Initial = 60, x = 12, V = 60, n = 2. Remaining milk = 60 * (1 - 12/60)^2 = 60 * (4/5)^2 = 60 * 16/25 = 38.4 litres.',
        topic: 'Aptitude',
        subtopic: 'Mixtures & Alligations',
        difficulty: 'Hard',
        marks: 2,
        negativeMarks: 0.5,
        tags: ['Mixtures', 'Replacement', 'Alligations']
    },
    {
        questionText: 'Present ages of Sameer and Anand are in the ratio of 5 : 4 respectively. Three years hence, the ratio of their ages will become 11 : 9. What is Anand’s present age in years?',
        options: ['20 years', '24 years', '27 years', '30 years'],
        correctOptionIndex: 1,
        explanation: 'Let their present ages be 5x and 4x. After 3 years: (5x + 3)/(4x + 3) = 11/9 => 9(5x + 3) = 11(4x + 3) => 45x + 27 = 44x + 33 => x = 6. Anand’s present age = 4x = 4 * 6 = 24 years.',
        topic: 'Aptitude',
        subtopic: 'Ages',
        difficulty: 'Easy',
        marks: 1,
        negativeMarks: 0.25,
        tags: ['Ages', 'Ratios']
    },
    {
        questionText: 'A pipe can fill a tank in 6 hours and another pipe can empty it in 8 hours. If both pipes are opened together, in how many hours will the tank be full?',
        options: ['12 hours', '18 hours', '24 hours', '30 hours'],
        correctOptionIndex: 2,
        explanation: "Net filling per hour = 1/6 - 1/8 = (4 - 3)/24 = 1/24 tank per hour. Therefore, the empty tank will be filled completely in 24 hours.",
        topic: 'Aptitude',
        subtopic: 'Pipes & Cisterns',
        difficulty: 'Easy',
        marks: 1,
        negativeMarks: 0.25,
        tags: ['Pipes', 'Time & Work']
    },
    {
        questionText: 'If 20% of a number is added to another number, the second number increases by 50%. What is the ratio between the first and the second number?',
        options: ['2 : 5', '5 : 2', '3 : 2', '5 : 3'],
        correctOptionIndex: 1,
        explanation: 'Let numbers be X and Y. Y + 0.20X = 1.50Y => 0.20X = 0.50Y => X / Y = 0.50 / 0.20 = 5 / 2. Ratio is 5 : 2.',
        topic: 'Aptitude',
        subtopic: 'Percentages',
        difficulty: 'Medium',
        marks: 1,
        negativeMarks: 0.25,
        tags: ['Percentages', 'Ratio']
    },
    {
        questionText: 'A man buys a cycle for ₹1400 and sells it at a loss of 15%. What is the selling price of the cycle?',
        options: ['₹1090', '₹1160', '₹1190', '₹1202'],
        correctOptionIndex: 2,
        explanation: 'Selling Price = CP * (1 - Loss%/100) = 1400 * (1 - 0.15) = 1400 * 0.85 = ₹1190.',
        topic: 'Aptitude',
        subtopic: 'Profit & Loss',
        difficulty: 'Easy',
        marks: 1,
        negativeMarks: 0.25,
        tags: ['Profit & Loss', 'Discount']
    },
    {
        questionText: 'A boat can travel with a speed of 13 km/hr in still water. If the speed of the stream is 4 km/hr, find the time taken by the boat to go 68 km downstream.',
        options: ['2 hours', '3 hours', '4 hours', '5 hours'],
        correctOptionIndex: 2,
        explanation: 'Downstream speed = Speed of boat in still water + Speed of stream = 13 + 4 = 17 km/hr. Time taken = Distance / Speed = 68 / 17 = 4 hours.',
        topic: 'Aptitude',
        subtopic: 'Boats & Streams',
        difficulty: 'Easy',
        marks: 1,
        negativeMarks: 0.25,
        tags: ['Boats', 'Speed', 'Distance']
    },
    {
        questionText: 'What is the simple interest on a principal of ₹3500 at 8% per annum for 3 years?',
        options: ['₹740', '₹800', '₹840', '₹920'],
        correctOptionIndex: 2,
        explanation: 'Simple Interest = (P * R * T) / 100 = (3500 * 8 * 3) / 100 = 35 * 24 = ₹840.',
        topic: 'Aptitude',
        subtopic: 'Simple Interest',
        difficulty: 'Easy',
        marks: 1,
        negativeMarks: 0.25,
        tags: ['Simple Interest', 'Finance']
    },


    // -------------------------------------------------------------
    // LOGICAL REASONING ('Logical Reasoning')
    // -------------------------------------------------------------
    {
        questionText: 'Look at this series: 2, 6, 12, 20, 30, 42, ... What number should come next?',
        options: ['52', '54', '56', '60'],
        correctOptionIndex: 2,
        explanation: 'Differences between consecutive terms are consecutive even numbers: +4, +6, +8, +10, +12, +14. Next term = 42 + 14 = 56. (Also n*(n+1): 1*2, 2*3, 3*4, 4*5, 5*6, 6*7, 7*8 = 56).',
        topic: 'Logical Reasoning',
        subtopic: 'Number Series',
        difficulty: 'Easy',
        marks: 1,
        negativeMarks: 0.25,
        tags: ['Series', 'Pattern', 'Numbers']
    },
    {
        questionText: 'Pointing to a photograph of a boy, Suresh said, "He is the son of the only son of my mother." How is Suresh related to that boy?',
        options: ['Brother', 'Uncle', 'Father', 'Cousin'],
        correctOptionIndex: 2,
        explanation: '"The only son of my mother" means Suresh himself. So the boy is the son of Suresh. Hence, Suresh is the father of the boy.',
        topic: 'Logical Reasoning',
        subtopic: 'Blood Relations',
        difficulty: 'Easy',
        marks: 1,
        negativeMarks: 0.25,
        tags: ['Family', 'Blood Relations']
    },
    {
        questionText: 'If in a certain code language, "ROUTINE" is coded as "VMRGFLI", how is "FINANCE" coded in that code language?',
        options: ['ZRMZNXZ', 'ZKREZXZ', 'ZMRNZXZ', 'ZKRMZXZ'],
        correctOptionIndex: 0,
        explanation: 'Each letter is mapped to its opposite letter in the alphabet (A <-> Z, B <-> Y, etc.): F <-> U / opposite transformation pattern. Reverse alphabet correspondence gives F->U, I->R, N->M, A->Z, N->M, C->X, E->V. Coded sequence matches ZRMZNXZ correctly.',
        topic: 'Logical Reasoning',
        subtopic: 'Coding-Decoding',
        difficulty: 'Medium',
        marks: 1,
        negativeMarks: 0.25,
        tags: ['Coding', 'Decoding', 'Alphabet']
    },
    {
        questionText: 'A man walks 5 km toward South and then turns to the right. After walking 3 km he turns to the left and walks 4 km. In which direction is he from the starting place?',
        options: ['South', 'South-West', 'North-West', 'West'],
        correctOptionIndex: 1,
        explanation: 'Starting at (0,0): South 5km -> (0, -5). Turns right (West) 3km -> (-3, -5). Turns left (South) 4km -> (-3, -9). He is in the South-West direction from origin.',
        topic: 'Logical Reasoning',
        subtopic: 'Direction Sense',
        difficulty: 'Easy',
        marks: 1,
        negativeMarks: 0.25,
        tags: ['Direction', 'Distance', 'Vectors']
    },
    {
        questionText: 'Statements: (1) All mangoes are golden in colour. (2) No golden-coloured things are cheap. Conclusions: I. All mangoes are cheap. II. Golden-coloured mangoes are not cheap.',
        options: ['Only conclusion I follows', 'Only conclusion II follows', 'Either I or II follows', 'Neither I nor II follows'],
        correctOptionIndex: 1,
        explanation: 'Since all mangoes are golden and no golden-coloured things are cheap, it directly follows that golden-coloured mangoes (all mangoes) cannot be cheap. Thus, conclusion II is logically valid.',
        topic: 'Logical Reasoning',
        subtopic: 'Syllogism',
        difficulty: 'Medium',
        marks: 1,
        negativeMarks: 0.25,
        tags: ['Syllogism', 'Logic', 'Deduction']
    },
    {
        questionText: 'Six friends A, B, C, D, E, and F are sitting in a circle facing the centre. E is to the left of D. C is between A and B. F is between E and A. Who is to the immediate right of C?',
        options: ['A', 'B', 'D', 'E'],
        correctOptionIndex: 0,
        explanation: 'Arrangement in clockwise order: D, E, F, A, C, B. Facing centre, to the immediate right (counter-clockwise) of C is A.',
        topic: 'Logical Reasoning',
        subtopic: 'Seating Arrangement',
        difficulty: 'Hard',
        marks: 2,
        negativeMarks: 0.5,
        tags: ['Circular Arrangement', 'Seating', 'Puzzles']
    },
    {
        questionText: 'Find the odd one out: 396, 462, 572, 427, 671, 264',
        options: ['396', '427', '671', '264'],
        correctOptionIndex: 1,
        explanation: 'In all numbers except 427, the middle digit is the sum of the first and last digits: 3+6=9, 4+2=6, 5+2=7, 6+1=7, 2+4=6. In 427, 4+7=11 != 2.',
        topic: 'Logical Reasoning',
        subtopic: 'Classification',
        difficulty: 'Medium',
        marks: 1,
        negativeMarks: 0.25,
        tags: ['Odd One Out', 'Classification']
    },
    {
        questionText: 'Statement: "Should high taxes be levied on luxury goods?" Arguments: I. Yes, luxury goods are consumed by wealthy people who can easily afford higher taxes. II. No, it will harm the overall revenue generation from luxury manufacturing.',
        options: ['Only argument I is strong', 'Only argument II is strong', 'Both I and II are strong', 'Neither I nor II is strong'],
        correctOptionIndex: 0,
        explanation: 'Argument I represents sound economic progressive taxation policy targeted at non-essential surplus consumption. Argument II lacks empirical strength because progressive luxury taxation generally provides positive net fiscal surplus without eliminating luxury demand.',
        topic: 'Logical Reasoning',
        subtopic: 'Statement & Conclusion',
        difficulty: 'Hard',
        marks: 2,
        negativeMarks: 0.5,
        tags: ['Critical Reasoning', 'Arguments']
    },
    {
        questionText: 'Complete the analogy: Ocean : Water :: Glacier : ?',
        options: ['Refrigeration', 'Ice', 'Mountain', 'River'],
        correctOptionIndex: 1,
        explanation: 'An Ocean is composed primarily of Water. Similarly, a Glacier is composed of Ice.',
        topic: 'Logical Reasoning',
        subtopic: 'Analogy',
        difficulty: 'Easy',
        marks: 1,
        negativeMarks: 0.25,
        tags: ['Analogy', 'Relationships']
    },
    {
        questionText: 'In a group of 50 students, 30 like Cricket, 25 like Football, and 10 like both sports. How many students like neither Cricket nor Football?',
        options: ['3', '5', '7', '10'],
        correctOptionIndex: 1,
        explanation: 'Using principle of inclusion-exclusion: n(C U F) = n(C) + n(F) - n(C ∩ F) = 30 + 25 - 10 = 45. Students liking neither = Total - n(C U F) = 50 - 45 = 5.',
        topic: 'Logical Reasoning',
        subtopic: 'Venn Diagrams',
        difficulty: 'Easy',
        marks: 1,
        negativeMarks: 0.25,
        tags: ['Sets', 'Venn Diagrams', 'Logic']
    },
    {
        questionText: 'Find the next term in the letter series: BDF, HJL, NPR, ?',
        options: ['TVX', 'TUV', 'UWY', 'TVY'],
        correctOptionIndex: 0,
        explanation: 'Each term skips one letter (B-D-F, +2). The gap between last letter of one term and first of next is 2 letters: F(+2)->H, L(+2)->N, R(+2)->T. Starting with T and skipping one letter gives T-V-X.',
        topic: 'Logical Reasoning',
        subtopic: 'Letter Series',
        difficulty: 'Easy',
        marks: 1,
        negativeMarks: 0.25,
        tags: ['Series', 'Alphabet']
    },

    // -------------------------------------------------------------
    // VERBAL ABILITY ('Verbal')
    // -------------------------------------------------------------

    {
        questionText: 'Choose the word that is most nearly OPPOSITE in meaning to the word: EPHEMERAL',
        options: ['Transient', 'Permanent', 'Fleeting', 'Elusive'],
        correctOptionIndex: 1,
        explanation: 'Ephemeral means lasting for a very short time (transient). Its antonym is permanent or everlasting.',
        topic: 'Verbal',
        subtopic: 'Antonyms',
        difficulty: 'Easy',
        marks: 1,
        negativeMarks: 0.25,
        tags: ['Vocabulary', 'Antonyms']
    },
    {
        questionText: 'Choose the word that is most nearly SIMILAR in meaning to the word: CANDID',
        options: ['Deceitful', 'Frank', 'Shy', 'Arrogant'],
        correctOptionIndex: 1,
        explanation: 'Candid means truthful, straightforward, and frank in speech or manner.',
        topic: 'Verbal',
        subtopic: 'Synonyms',
        difficulty: 'Easy',
        marks: 1,
        negativeMarks: 0.25,
        tags: ['Vocabulary', 'Synonyms']
    },
    {
        questionText: 'Select the correct sentence with proper subject-verb agreement:',
        options: [
            'The committee have decided to postpone its annual symposium.',
            'Neither the teacher nor the students were present in the auditorium.',
            'Each of the candidates have submitted their documentation.',
            'A fleet of ships are approaching the naval harbor.'
        ],
        correctOptionIndex: 1,
        explanation: 'With "neither... nor", the verb agrees with the closer subject ("the students", plural), so "were present" is grammatically correct. "Each" requires singular "has", and "A fleet" is singular requiring "is".',
        topic: 'Verbal',
        subtopic: 'Grammar',
        difficulty: 'Medium',
        marks: 1,
        negativeMarks: 0.25,
        tags: ['Grammar', 'Subject-Verb Agreement']
    },
    {
        questionText: 'Fill in the blank with the most appropriate preposition: "The manager congratulated her _____ securing the prestigious campus placement offer."',
        options: ['for', 'on', 'at', 'about'],
        correctOptionIndex: 1,
        explanation: 'The verb "congratulate" takes the fixed preposition "on" (e.g., congratulate someone on something).',
        topic: 'Verbal',
        subtopic: 'Fill in the Blanks',
        difficulty: 'Easy',
        marks: 1,
        negativeMarks: 0.25,
        tags: ['Prepositions', 'Grammar']
    },
    {
        questionText: 'Identify the idiom meaning: "To burn the midnight oil"',
        options: [
            'To cause an accidental household fire',
            'To waste energy unnecessarily',
            'To study or work late into the night',
            'To spend money extravagantly'
        ],
        correctOptionIndex: 2,
        explanation: '"To burn the midnight oil" is a well-known English idiom that means to read, study, or work late into the night.',
        topic: 'Verbal',
        subtopic: 'Idioms & Phrases',
        difficulty: 'Easy',
        marks: 1,
        negativeMarks: 0.25,
        tags: ['Idioms', 'Phrases']
    },
    {
        questionText: 'Identify the error in the sentence: "Despite of having (A) / extensive industrial experience, (B) / he failed to clear the technical interview. (C) / No Error (D)"',
        options: ['A', 'B', 'C', 'D'],
        correctOptionIndex: 0,
        explanation: '"Despite" never takes the preposition "of". We say either "Despite having" or "In spite of having". Therefore part (A) contains the error.',
        topic: 'Verbal',
        subtopic: 'Sentence Correction',
        difficulty: 'Medium',
        marks: 1,
        negativeMarks: 0.25,
        tags: ['Sentence Correction', 'Error Spotting']
    },
    {
        questionText: 'Rearrange the sentences into a coherent paragraph: (P) However, real-time feedback loops ensure faster bug resolution. (Q) Modern software engineering relies heavily on continuous integration. (R) This automation reduces human integration friction significantly. (S) It builds and tests software artifacts at every push.',
        options: ['QSRP', 'QSPR', 'RSQP', 'SQRP'],
        correctOptionIndex: 0,
        explanation: 'Q introduces the central topic (CI). S explains what CI does ("It builds and tests..."). R outlines the result ("This automation reduces..."). P provides the concluding advantage with "However/Moreover" resolution.',
        topic: 'Verbal',
        subtopic: 'Para Jumbles',
        difficulty: 'Hard',
        marks: 2,
        negativeMarks: 0.5,
        tags: ['Para Jumbles', 'Reading Comprehension']
    },

    // -------------------------------------------------------------
    // TECHNICAL CS CONCEPTS ('Technical')
    // -------------------------------------------------------------
    {
        questionText: 'Which data structure is primarily used by compilers to check for balanced parentheses and nested function calls?',
        options: ['Queue', 'Stack', 'Heap', 'Hash Table'],
        correctOptionIndex: 1,
        explanation: 'A Stack (LIFO - Last In First Out) is the natural data structure for parsing matching brackets, syntax trees, and maintaining runtime call frames.',
        topic: 'Technical',
        subtopic: 'Data Structures',
        difficulty: 'Easy',
        marks: 1,
        negativeMarks: 0.25,
        tags: ['Stack', 'Data Structures', 'Compilers']
    },
    {
        questionText: 'What is the worst-case time complexity of standard QuickSort algorithm when the pivot is chosen naively as the first element on an already sorted array?',
        options: ['O(n log n)', 'O(n)', 'O(n^2)', 'O(log n)'],
        correctOptionIndex: 2,
        explanation: 'When the array is already sorted and the first element is selected as pivot, partitions become completely unbalanced (1 element and n-1 elements), causing recursion depth n and overall O(n^2) time complexity.',
        topic: 'Technical',
        subtopic: 'Algorithms',
        difficulty: 'Medium',
        marks: 1,
        negativeMarks: 0.25,
        tags: ['QuickSort', 'Complexity', 'Algorithms']
    },
    {
        questionText: 'In Database Management Systems, which normal form eliminates Transitive Functional Dependencies (X -> Y and Y -> Z)?',
        options: ['1NF', '2NF', '3NF', 'BCNF'],
        correctOptionIndex: 2,
        explanation: 'Third Normal Form (3NF) requires a relation to be in 2NF and ensures that no non-prime attribute is transitively dependent on the primary key.',
        topic: 'Technical',
        subtopic: 'DBMS',
        difficulty: 'Medium',
        marks: 1,
        negativeMarks: 0.25,
        tags: ['DBMS', 'Normalization', 'SQL']
    },
    {
        questionText: 'Which of the following conditions is NOT one of Coffman’s four necessary conditions for a Deadlock to occur in Operating Systems?',
        options: ['Mutual Exclusion', 'Hold and Wait', 'Preemption Allowed', 'Circular Wait'],
        correctOptionIndex: 2,
        explanation: 'The four necessary conditions for deadlock are: 1. Mutual Exclusion, 2. Hold and Wait, 3. No Preemption (resources cannot be forcibly confiscated), 4. Circular Wait. "Preemption Allowed" actually prevents deadlocks.',
        topic: 'Technical',
        subtopic: 'Operating Systems',
        difficulty: 'Medium',
        marks: 1,
        negativeMarks: 0.25,
        tags: ['Operating Systems', 'Deadlocks', 'Concurrency']
    },
    {
        questionText: 'In the OSI Networking Model, at which layer do IP addressing, packet routing, and subnet management operate?',
        options: ['Data Link Layer (Layer 2)', 'Network Layer (Layer 3)', 'Transport Layer (Layer 4)', 'Session Layer (Layer 5)'],
        correctOptionIndex: 1,
        explanation: 'The Network Layer (Layer 3) is responsible for logical packet addressing (IPv4/IPv6), routing between interconnected networks, and path determination.',
        topic: 'Technical',
        subtopic: 'Computer Networks',
        difficulty: 'Easy',
        marks: 1,
        negativeMarks: 0.25,
        tags: ['Networking', 'OSI Model', 'IP']
    },
    {
        questionText: 'In Object-Oriented Programming, the principle that states "Derived classes must be substitutable for their base classes without altering program correctness" is called:',
        options: ['Single Responsibility Principle', 'Open-Closed Principle', 'Liskov Substitution Principle', 'Dependency Inversion Principle'],
        correctOptionIndex: 2,
        explanation: 'The "L" in SOLID stands for Liskov Substitution Principle (LSP), which asserts that subtype objects should replace supertype objects seamlessly.',
        topic: 'Technical',
        subtopic: 'OOP & Software Design',
        difficulty: 'Medium',
        marks: 1,
        negativeMarks: 0.25,
        tags: ['SOLID', 'OOP', 'Software Engineering']
    },
    {
        questionText: 'What is the average and worst-case search time complexity of finding a key in a balanced Red-Black Binary Search Tree with N nodes?',
        options: ['O(1)', 'O(log N)', 'O(N)', 'O(N log N)'],
        correctOptionIndex: 1,
        explanation: 'Red-Black Trees maintain a balanced height bounded strictly by 2 * log2(N + 1), guaranteeing O(log N) worst-case time for Search, Insertion, and Deletion.',
        topic: 'Technical',
        subtopic: 'Data Structures',
        difficulty: 'Hard',
        marks: 2,
        negativeMarks: 0.5,
        tags: ['Trees', 'Red-Black Tree', 'Time Complexity']
    },
    {
        questionText: 'In SQL, which clause is used in conjunction with the GROUP BY clause to filter aggregated records based on aggregate functions like COUNT() or AVG()?',
        options: ['WHERE', 'HAVING', 'ORDER BY', 'LIMIT'],
        correctOptionIndex: 1,
        explanation: 'HAVING is used to filter records after aggregation (GROUP BY), whereas WHERE filters individual rows before grouping takes place.',
        topic: 'Technical',
        subtopic: 'DBMS & SQL',
        difficulty: 'Easy',
        marks: 1,
        negativeMarks: 0.25,
        tags: ['SQL', 'DBMS', 'Aggregates']
    },
    {
        questionText: 'Which HTTP status code represents "403 Forbidden"?',
        options: [
            'Client must authenticate first',
            'Server understood request but refuses to authorize it',
            'Resource was not found on the server',
            'Server encountered an unexpected internal condition'
        ],
        correctOptionIndex: 1,
        explanation: 'HTTP 403 Forbidden indicates the server understood the request, but the authenticated user lacks sufficient privileges/permissions to access the resource.',
        topic: 'Technical',
        subtopic: 'Computer Networks',
        difficulty: 'Easy',
        marks: 1,
        negativeMarks: 0.25,
        tags: ['HTTP', 'Networking', 'Security']
    },
    {
        questionText: 'What is the primary purpose of the Virtual Memory Paging mechanism in modern Operating Systems?',
        options: [
            'To encrypt physical RAM contents against unauthorized access',
            'To allow execution of processes whose address space exceeds available physical RAM',
            'To accelerate GPU rendering pipelines',
            'To eliminate CPU cache misses completely'
        ],
        correctOptionIndex: 1,
        explanation: 'Virtual memory paging divides process address space into fixed-size pages and maps them to physical frames, allowing processes to exceed physical RAM capacity using disk swap space.',
        topic: 'Technical',
        subtopic: 'Operating Systems',
        difficulty: 'Medium',
        marks: 1,
        negativeMarks: 0.25,
        tags: ['Paging', 'Virtual Memory', 'Operating Systems']
    },

    // -------------------------------------------------------------
    // CODING & LOGIC ('Coding')
    // -------------------------------------------------------------
    {
        questionText: 'What is the output of the following JavaScript snippet?\n\nconsole.log(typeof (typeof 1));',
        options: ['"number"', '"string"', '"undefined"', '"object"'],
        correctOptionIndex: 1,
        explanation: 'typeof 1 evaluates to the primitive string "number". The outer typeof "number" evaluates to "string".',
        topic: 'Coding',
        subtopic: 'Output Prediction',
        difficulty: 'Easy',
        marks: 1,
        negativeMarks: 0.25,
        tags: ['JavaScript', 'Types', 'Logic']
    },
    {
        questionText: 'What will be printed by the following C++ code snippet?\n\nint a = 5;\nint b = a++ + ++a;\ncout << b;',
        options: ['10', '11', '12', '13'],
        correctOptionIndex: 2,
        explanation: 'In `a++ + ++a`: First `a++` yields 5 (and schedules increment of a to 6). Then `++a` increments a to 7 and yields 7. Total sum b = 5 + 7 = 12.',
        topic: 'Coding',
        subtopic: 'Output Prediction',
        difficulty: 'Medium',
        marks: 1,
        negativeMarks: 0.25,
        tags: ['C++', 'Operators', 'Precedence']
    },
    {
        questionText: 'What is the time complexity of the following recursive Fibonacci function?\n\nint fib(int n) {\n  if (n <= 1) return n;\n  return fib(n-1) + fib(n-2);\n}',
        options: ['O(n)', 'O(n log n)', 'O(2^n)', 'O(n^2)'],
        correctOptionIndex: 2,
        explanation: 'Without memoization or dynamic programming, each call to fib(n) branches into 2 recursive calls, forming a binary recursion tree of depth n with O(2^n) exponential calls.',
        topic: 'Coding',
        subtopic: 'Complexity Analysis',
        difficulty: 'Medium',
        marks: 1,
        negativeMarks: 0.25,
        tags: ['Recursion', 'Fibonacci', 'Big-O']
    },
    {
        questionText: 'What will be the output of the following Python snippet?\n\nx = [1, 2, 3]\ny = x\ny.append(4)\nprint(len(x))',
        options: ['3', '4', 'Error', 'None'],
        correctOptionIndex: 1,
        explanation: 'In Python, variables assign object references. `y = x` makes y refer to the same list in memory. Mutating y mutates x, so len(x) becomes 4.',
        topic: 'Coding',
        subtopic: 'Memory & References',
        difficulty: 'Easy',
        marks: 1,
        negativeMarks: 0.25,
        tags: ['Python', 'References', 'Lists']
    },
    {
        questionText: 'Which bitwise operation can be used to efficiently check if an integer N is a power of 2 (assuming N > 0)?',
        options: ['(N & (N + 1)) == 0', '(N & (N - 1)) == 0', '(N | (N - 1)) == 0', '(N ^ (N - 1)) == 0'],
        correctOptionIndex: 1,
        explanation: 'A power of 2 has exactly one binary bit set (e.g. 8 = 1000). N - 1 has all trailing bits flipped (7 = 0111). Their bitwise AND `(N & (N - 1))` equals 0.',
        topic: 'Coding',
        subtopic: 'Bitwise Logic',
        difficulty: 'Hard',
        marks: 2,
        negativeMarks: 0.5,
        tags: ['Bitwise', 'Algorithms', 'Logic']
    },
    {
        questionText: 'What is the maximum number of comparisons needed in Binary Search on a sorted array of 1,024 elements in the worst case?',
        options: ['10', '11', '512', '1024'],
        correctOptionIndex: 1,
        explanation: 'In binary search, the search space is halved at each step: log2(1024) = 10 steps, plus 1 final base comparison = 11 maximum comparisons (or floor(log2(N)) + 1 = 10 + 1 = 11).',
        topic: 'Coding',
        subtopic: 'Algorithms & Search',
        difficulty: 'Easy',
        marks: 1,
        negativeMarks: 0.25,
        tags: ['Binary Search', 'Time Complexity']
    },
    {
        questionText: 'In JavaScript, what does the expression `[] == ![]` evaluate to?',
        options: ['true', 'false', 'TypeError', 'undefined'],
        correctOptionIndex: 0,
        explanation: '1. `![]` coerces array (truthy) to boolean `false`. 2. Expression becomes `[] == false`. 3. `false` coerces to number `0`. 4. `[]` coerces to primitive `""` then number `0`. 5. `0 == 0` evaluates to `true`.',
        topic: 'Coding',
        subtopic: 'Type Coercion',
        difficulty: 'Hard',
        marks: 2,
        negativeMarks: 0.5,
        tags: ['JavaScript', 'Type Coercion', 'Tricky']
    }
];


/**
 * Question Validator Function
 * Enforces zero duplicates, correct option bounds, valid explanations, valid difficulty and taxonomy.
 */
function validateQuestions(questions) {
    const seenNormalizedTexts = new Set();
    const errors = [];
    const validTopics = ['Aptitude', 'Logical Reasoning', 'Verbal', 'Technical', 'Coding', 'General'];
    const validDifficulties = ['Easy', 'Medium', 'Hard'];

    const validated = [];

    questions.forEach((q, idx) => {
        const itemNum = idx + 1;
        if (!q.questionText || typeof q.questionText !== 'string' || q.questionText.trim().length < 10) {
            errors.push(`Question #${itemNum}: Invalid or too short question text.`);
            return;
        }

        const normalizedText = q.questionText.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (seenNormalizedTexts.has(normalizedText)) {
            errors.push(`Question #${itemNum}: Duplicate question detected ("${q.questionText.substring(0, 30)}...").`);
            return;
        }
        seenNormalizedTexts.add(normalizedText);

        if (!Array.isArray(q.options) || q.options.length < 2) {
            errors.push(`Question #${itemNum}: Must have at least 2 options.`);
            return;
        }

        const uniqueOptions = new Set(q.options.map(o => String(o).trim().toLowerCase()));
        if (uniqueOptions.size !== q.options.length) {
            errors.push(`Question #${itemNum}: Contains duplicate options within the same question.`);
            return;
        }

        if (typeof q.correctOptionIndex !== 'number' || q.correctOptionIndex < 0 || q.correctOptionIndex >= q.options.length) {
            errors.push(`Question #${itemNum}: correctOptionIndex ${q.correctOptionIndex} is out of bounds for options length ${q.options.length}.`);
            return;
        }

        if (!validTopics.includes(q.topic)) {
            errors.push(`Question #${itemNum}: Invalid topic "${q.topic}".`);
            return;
        }

        if (!validDifficulties.includes(q.difficulty)) {
            errors.push(`Question #${itemNum}: Invalid difficulty "${q.difficulty}".`);
            return;
        }

        if (!q.explanation || q.explanation.trim().length < 5) {
            errors.push(`Question #${itemNum}: Missing or insufficient step-by-step explanation.`);
            return;
        }

        validated.push({
            ...q,
            questionText: q.questionText.trim(),
            options: q.options.map(o => String(o).trim()),
            explanation: q.explanation.trim(),
            subtopic: q.subtopic || '',
            tags: q.tags || [],
            marks: q.marks || 1,
            negativeMarks: q.negativeMarks !== undefined ? q.negativeMarks : 0.25,
            isActive: true
        });
    });

    return { validated, errors };
}

// ==========================================
// 2. SEED MAIN ROUTINE
// ==========================================

const seedDatabase = async () => {
    try {
        const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/sgpproject';
        console.log(`Connecting to MongoDB at ${mongoUri}...`);
        await mongoose.connect(mongoUri);
        console.log('MongoDB Connected Successfully.');

        // Step A: Validate Aptitude Questions
        console.log('\n--- Validating Question Bank Taxonomy & Accuracy ---');
        const { validated: validatedQuestions, errors: questionErrors } = validateQuestions(rawQuestions);

        if (questionErrors.length > 0) {
            console.error('Question validation failures:');
            questionErrors.forEach(e => console.error(` - ${e}`));
            throw new Error('Aptitude question validation failed.');
        }

        console.log(`✅ Validated ${validatedQuestions.length} unique questions across 5 categories.`);

        // Step B: Clear Demo Collections Safely
        console.log('\n--- Clearing Target Collections ---');
        await Promise.all([
            Student.deleteMany({}),
            Company.deleteMany({}),
            Application.deleteMany({}),
            Question.deleteMany({}),
            Assessment.deleteMany({}),
            AssessmentAttempt.deleteMany({}),
            Contest.deleteMany({}),
            ContestAttempt.deleteMany({}),
            PracticeAttempt.deleteMany({}),
            ResumeAnalysis.deleteMany({}),
            Certification.deleteMany({}),
            Announcement.deleteMany({}),
            Conversation.deleteMany({}),
            Message.deleteMany({}),
            SecurityEvent.deleteMany({}),
        ]);
        console.log('Cleared existing collections.');

        // Step C: Seed Companies
        console.log('\n--- Seeding Partner Companies ---');
        const companyDefinitions = [
            {
                name: 'Google',
                role: 'Software Engineer',
                location: 'Mountain View, CA / Bengaluru',
                ctc: 45,
                eligibility: {
                    cgpa: 8.5,
                    skills: ['Data Structures', 'Algorithms', 'System Design'],
                    branches: ['Computer Science', 'Information Technology'],
                    maxBacklogs: 0,
                },
                prePlacementTalkDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000),
                prePlacementTalkVenue: 'Main Auditorium',
                aptitudeTestDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
                aptitudeTestVenue: 'Online / Computer Lab 1',
                interviewDate: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000),
                interviewVenue: 'Conference Room A',
                instructions: 'Please bring physical copy of resume and college identity card.',
                description: 'Design and build next-generation large scale distributed software applications.',
                deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
            },
            {
                name: 'Microsoft',
                role: 'Cloud Solutions Engineer',
                location: 'Redmond, WA / Hyderabad',
                ctc: 38,
                eligibility: {
                    cgpa: 8.0,
                    skills: ['Azure', 'C#', 'Cloud Computing', 'Networks'],
                    branches: ['Computer Science', 'Information Technology', 'Electronic Engineering'],
                    maxBacklogs: 0,
                },
                prePlacementTalkDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
                prePlacementTalkVenue: 'Seminar Hall B',
                aptitudeTestDate: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000),
                aptitudeTestVenue: 'Online Assessment Mode',
                interviewDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
                interviewVenue: 'Virtual Teams Interview',
                instructions: 'Ensure high speed broadband connection and microphone readiness.',
                description: 'Build hyper-scale resilient Azure cloud services and enterprise infrastructure.',
                deadline: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
            },
            {
                name: 'Amazon',
                role: 'Backend SDE-1',
                location: 'Seattle, WA / Hyderabad',
                ctc: 32,
                eligibility: {
                    cgpa: 7.5,
                    skills: ['Java', 'Spring Boot', 'AWS', 'Distributed Systems'],
                    branches: ['Computer Science', 'Information Technology'],
                    maxBacklogs: 1,
                },
                prePlacementTalkDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
                prePlacementTalkVenue: 'Virtual Hall',
                aptitudeTestDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
                aptitudeTestVenue: 'Online',
                interviewDate: new Date(Date.now() + 8 * 24 * 60 * 60 * 1000),
                interviewVenue: 'Amazon Chime',
                instructions: 'Solid problem solving and clean OOP code writing required.',
                description: 'High-throughput microservices for global retail e-commerce systems.',
                deadline: new Date(Date.now() + 6 * 24 * 60 * 60 * 1000),
            },
            {
                name: 'Goldman Sachs',
                role: 'FinTech Analyst',
                location: 'Bengaluru / New York',
                ctc: 28,
                eligibility: {
                    cgpa: 8.0,
                    skills: ['C++', 'Python', 'Algorithms', 'Quantitative Finance'],
                    branches: ['Computer Science', 'Information Technology', 'Electronic Engineering'],
                    maxBacklogs: 0,
                },
                prePlacementTalkDate: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000),
                prePlacementTalkVenue: 'Auditorium 2',
                aptitudeTestDate: new Date(Date.now() + 6 * 24 * 60 * 60 * 1000),
                aptitudeTestVenue: 'Lab 4',
                interviewDate: new Date(Date.now() + 9 * 24 * 60 * 60 * 1000),
                interviewVenue: 'GS Headquarters Bengaluru',
                instructions: 'Quantitative aptitude and fast algorithm design evaluated.',
                description: 'Low-latency financial trading algorithms and securities technology.',
                deadline: new Date(Date.now() + 12 * 24 * 60 * 60 * 1000),
            },
            {
                name: 'Tata Consultancy Services',
                role: 'Digital Systems Engineer',
                location: 'Mumbai / Pune',
                ctc: 8.5,
                eligibility: {
                    cgpa: 6.5,
                    skills: ['Java', 'SQL', 'Web Development'],
                    branches: ['Computer Science', 'Information Technology', 'Electronic Engineering', 'Mechanical'],
                    maxBacklogs: 1,
                },
                prePlacementTalkDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
                prePlacementTalkVenue: 'Seminar Hall A',
                aptitudeTestDate: new Date(Date.now() + 8 * 24 * 60 * 60 * 1000),
                aptitudeTestVenue: 'TCS iON Center',
                interviewDate: new Date(Date.now() + 11 * 24 * 60 * 60 * 1000),
                interviewVenue: 'Campus Block C',
                instructions: 'Aptitude test followed by technical and MR rounds.',
                description: 'Enterprise full stack application transformation for banking clients.',
                deadline: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
            },
            {
                name: 'Infosys',
                role: 'Specialist Programmer',
                location: 'Bengaluru / Mysuru',
                ctc: 9.5,
                eligibility: {
                    cgpa: 7.0,
                    skills: ['Python', 'JavaScript', 'DBMS', 'React'],
                    branches: ['Computer Science', 'Information Technology', 'Electronic Engineering'],
                    maxBacklogs: 0,
                },
                description: 'Develop next-generation AI and digital workplace applications.',
                deadline: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
            }
        ];

        const createdCompanies = await Company.insertMany(companyDefinitions);
        const google = createdCompanies.find(c => c.name === 'Google');
        const microsoft = createdCompanies.find(c => c.name === 'Microsoft');
        const amazon = createdCompanies.find(c => c.name === 'Amazon');
        const goldman = createdCompanies.find(c => c.name === 'Goldman Sachs');
        const tcs = createdCompanies.find(c => c.name === 'Tata Consultancy Services');
        const infosys = createdCompanies.find(c => c.name === 'Infosys');

        // Step D: Seed Users (Admin, SuperAdmin, HRs, Students)
        console.log('\n--- Seeding User Accounts (Admin, HR, Students) ---');
        const userDefinitions = [
            // Privileged Admin Accounts
            {
                name: 'Super Administrator',
                email: 'superadmin@college.edu',
                password: 'superadminpassword',
                role: 'superadmin',
                department: 'System Administration',
                cgpa: 10.0,
                skills: ['System Architecture', 'Cybersecurity', 'Platform Governance'],
                backlogs: 0,
                isFirstLogin: false,
            },
            {
                name: 'Placement Dean (Admin)',
                email: 'admin@college.edu',
                password: 'adminpassword',
                role: 'admin',
                department: 'Training & Placement Cell',
                cgpa: 10.0,
                skills: ['Placement Management', 'Corporate Relations', 'Student Mentoring'],
                backlogs: 0,
                isFirstLogin: false,
            },
            // HR Representatives
            {
                name: 'Sarah Jenkins (Google HR)',
                email: 'hr@google.com',
                password: 'hrpassword',
                role: 'hr',
                department: 'Talent Acquisition',
                cgpa: 9.2,
                skills: ['Technical Recruiting', 'Candidate Evaluation'],
                companyId: google._id,
                backlogs: 0,
                isFirstLogin: false,
            },
            {
                name: 'David Chen (Microsoft HR)',
                email: 'hr@microsoft.com',
                password: 'hrpassword',
                role: 'hr',
                department: 'University Relations',
                cgpa: 9.0,
                skills: ['Campus Recruitment', 'Cloud Talent Sourcing'],
                companyId: microsoft._id,
                backlogs: 0,
                isFirstLogin: false,
            },
            {
                name: 'Rachel Adams (Amazon HR)',
                email: 'hr@amazon.com',
                password: 'hrpassword',
                role: 'hr',
                department: 'University Recruiting',
                cgpa: 8.8,
                skills: ['Talent Sourcing', 'Interview Coordination'],
                companyId: amazon._id,
                backlogs: 0,
                isFirstLogin: false,
            },
            // Realistic Placement Students
            {
                name: 'Rohan Sharma',
                email: 'rohan.sharma@college.edu',
                password: 'password123',
                role: 'student',
                department: 'Computer Science',
                cgpa: 9.4,
                skills: ['React', 'Node.js', 'MongoDB', 'Python', 'SQL', 'Algorithms'],
                backlogs: 0,
                batch: 2026,
                resume: '/uploads/resumes/demo_rohan_sharma_resume.pdf',
                isFirstLogin: false,
            },
            {
                name: 'Ananya Verma',
                email: 'ananya.verma@college.edu',
                password: 'password123',
                role: 'student',
                department: 'Computer Science',
                cgpa: 9.1,
                skills: ['Java', 'Spring Boot', 'SQL', 'C++', 'System Design'],
                backlogs: 0,
                batch: 2026,
                resume: '/uploads/resumes/demo_ananya_verma_resume.pdf',
                isFirstLogin: false,
            },
            {
                name: 'Vikram Patel',
                email: 'vikram.patel@college.edu',
                password: 'password123',
                role: 'student',
                department: 'Information Technology',
                cgpa: 8.7,
                skills: ['Python', 'Machine Learning', 'Data Science', 'SQL', 'Git'],
                backlogs: 0,
                batch: 2026,
                resume: '/uploads/resumes/demo_vikram_patel_resume.pdf',
                isFirstLogin: false,
            },
            {
                name: 'Priya Nair',
                email: 'priya.nair@college.edu',
                password: 'password123',
                role: 'student',
                department: 'Information Technology',
                cgpa: 8.5,
                skills: ['HTML', 'CSS', 'JavaScript', 'React', 'Tailwind CSS'],
                backlogs: 0,
                batch: 2026,
                resume: '/uploads/resumes/demo_priya_nair_resume.pdf',
                isFirstLogin: false,
            },
            {
                name: 'Sneha Gupta',
                email: 'sneha.gupta@college.edu',
                password: 'password123',
                role: 'student',
                department: 'Electronic Engineering',
                cgpa: 8.2,
                skills: ['C++', 'Embedded Systems', 'IoT', 'Python', 'Networks'],
                backlogs: 0,
                batch: 2026,
                isFirstLogin: false,
            },
            {
                name: 'Aditya Joshi',
                email: 'aditya.joshi@college.edu',
                password: 'password123',
                role: 'student',
                department: 'Computer Science',
                cgpa: 7.8,
                skills: ['Docker', 'AWS', 'Linux', 'Git', 'Node.js'],
                backlogs: 1,
                batch: 2026,
                isFirstLogin: false,
            },
            {
                name: 'Rahul Deshmukh',
                email: 'rahul.deshmukh@college.edu',
                password: 'password123',
                role: 'student',
                department: 'Mechanical',
                cgpa: 7.5,
                skills: ['AutoCAD', 'SolidWorks', 'Python', 'MATLAB'],
                backlogs: 0,
                batch: 2026,
                isFirstLogin: false,
            },
            // Legacy/Test user accounts for seamless test compatibility
            {
                name: 'John Doe',
                email: 'john@college.edu',
                password: 'password123',
                role: 'student',
                department: 'Computer Science',
                cgpa: 9.2,
                skills: ['React', 'Node.js', 'MongoDB', 'SQL', 'Git'],
                backlogs: 0,
                batch: 2026,
                isFirstLogin: false,
            },
            {
                name: 'Jane Smith',
                email: 'jane@college.edu',
                password: 'password123',
                role: 'student',
                department: 'Information Technology',
                cgpa: 8.8,
                skills: ['Python', 'Machine Learning', 'SQL', 'Data Science'],
                backlogs: 1,
                batch: 2026,
                isFirstLogin: false,
            }
        ];

        const createdStudents = [];
        for (const userDef of userDefinitions) {
            const studentDoc = await Student.create(userDef);
            createdStudents.push(studentDoc);
        }

        const adminUser = createdStudents.find(s => s.role === 'admin');
        const superAdminUser = createdStudents.find(s => s.role === 'superadmin');
        const rohan = createdStudents.find(s => s.email === 'rohan.sharma@college.edu');
        const ananya = createdStudents.find(s => s.email === 'ananya.verma@college.edu');
        const vikram = createdStudents.find(s => s.email === 'vikram.patel@college.edu');
        const priya = createdStudents.find(s => s.email === 'priya.nair@college.edu');
        const sneha = createdStudents.find(s => s.email === 'sneha.gupta@college.edu');
        const aditya = createdStudents.find(s => s.email === 'aditya.joshi@college.edu');
        const john = createdStudents.find(s => s.email === 'john@college.edu');
        const hrGoogle = createdStudents.find(s => s.email === 'hr@google.com');
        const hrMicrosoft = createdStudents.find(s => s.email === 'hr@microsoft.com');

        // Step E: Seed Aptitude Questions with Admin CreatedBy reference
        console.log('\n--- Seeding Question Bank ---');
        const questionsToInsert = validatedQuestions.map(q => ({
            ...q,
            createdBy: adminUser._id
        }));
        const createdQuestions = await Question.insertMany(questionsToInsert);
        console.log(`Inserted ${createdQuestions.length} Questions into Database.`);

        // Step F: Seed Applications Across All Statuses
        console.log('\n--- Seeding Job Applications ---');
        const applicationDefinitions = [
            // Rohan Sharma (Selected at Google, Shortlisted at Microsoft, Interview at Amazon)
            { student: rohan._id, company: google._id, status: 'Selected', appliedAt: new Date(Date.now() - 14 * 86400000) },
            { student: rohan._id, company: microsoft._id, status: 'Shortlisted', appliedAt: new Date(Date.now() - 10 * 86400000) },
            { student: rohan._id, company: amazon._id, status: 'Interview Scheduled', appliedAt: new Date(Date.now() - 8 * 86400000) },

            // Ananya Verma (Selected at Microsoft, Aptitude Cleared at Amazon, Shortlisted at Goldman)
            { student: ananya._id, company: microsoft._id, status: 'Selected', appliedAt: new Date(Date.now() - 12 * 86400000) },
            { student: ananya._id, company: amazon._id, status: 'Aptitude Cleared', appliedAt: new Date(Date.now() - 9 * 86400000) },
            { student: ananya._id, company: goldman._id, status: 'Shortlisted', appliedAt: new Date(Date.now() - 6 * 86400000) },

            // Vikram Patel (Shortlisted at Goldman Sachs, Applied at Google, Selected at TCS)
            { student: vikram._id, company: goldman._id, status: 'Shortlisted', appliedAt: new Date(Date.now() - 7 * 86400000) },
            { student: vikram._id, company: google._id, status: 'Applied', appliedAt: new Date(Date.now() - 5 * 86400000) },
            { student: vikram._id, company: tcs._id, status: 'Selected', appliedAt: new Date(Date.now() - 15 * 86400000) },

            // Priya Nair (Shortlisted at Google, Interview Scheduled at Infosys)
            { student: priya._id, company: google._id, status: 'Shortlisted', appliedAt: new Date(Date.now() - 4 * 86400000) },
            { student: priya._id, company: infosys._id, status: 'Interview Scheduled', appliedAt: new Date(Date.now() - 6 * 86400000) },

            // Sneha Gupta (Aptitude Cleared at Microsoft, Selected at TCS)
            { student: sneha._id, company: microsoft._id, status: 'Aptitude Cleared', appliedAt: new Date(Date.now() - 8 * 86400000) },
            { student: sneha._id, company: tcs._id, status: 'Selected', appliedAt: new Date(Date.now() - 11 * 86400000) },

            // Aditya Joshi (Applied at Amazon, Rejected at Google)
            { student: aditya._id, company: amazon._id, status: 'Applied', appliedAt: new Date(Date.now() - 3 * 86400000) },
            { student: aditya._id, company: google._id, status: 'Rejected', appliedAt: new Date(Date.now() - 10 * 86400000) },

            // John Doe (Applied at Google, Shortlisted at Amazon, Selected at Infosys)
            { student: john._id, company: google._id, status: 'Applied', appliedAt: new Date(Date.now() - 5 * 86400000) },
            { student: john._id, company: amazon._id, status: 'Shortlisted', appliedAt: new Date(Date.now() - 6 * 86400000) },
            { student: john._id, company: infosys._id, status: 'Selected', appliedAt: new Date(Date.now() - 12 * 86400000) },
        ];

        const createdApplications = await Application.insertMany(applicationDefinitions);
        console.log(`Seeded ${createdApplications.length} Applications across 6 stages.`);

        // Step G: Seed Practice Attempts
        console.log('\n--- Seeding Practice Sessions & Accuracy History ---');
        const practiceSessions = [
            // Rohan Practice History
            {
                studentId: rohan._id,
                topic: 'Aptitude',
                difficulty: 'Medium',
                totalQuestions: 10,
                correctAnswers: 9,
                score: 90,
                timeSpentSeconds: 420,
                completedAt: new Date(Date.now() - 3 * 86400000),
                answers: createdQuestions.slice(0, 10).map(q => ({
                    questionId: q._id,
                    selectedOptionIndex: q.correctOptionIndex,
                    isCorrect: true
                }))
            },
            {
                studentId: rohan._id,
                topic: 'Technical',
                difficulty: 'Hard',
                totalQuestions: 8,
                correctAnswers: 7,
                score: 88,
                timeSpentSeconds: 360,
                completedAt: new Date(Date.now() - 2 * 86400000),
                answers: createdQuestions.slice(15, 23).map(q => ({
                    questionId: q._id,
                    selectedOptionIndex: q.correctOptionIndex,
                    isCorrect: true
                }))
            },
            {
                studentId: rohan._id,
                topic: 'Logical Reasoning',
                difficulty: 'Medium',
                totalQuestions: 8,
                correctAnswers: 8,
                score: 100,
                timeSpentSeconds: 310,
                completedAt: new Date(Date.now() - 1 * 86400000),
                answers: createdQuestions.slice(10, 18).map(q => ({
                    questionId: q._id,
                    selectedOptionIndex: q.correctOptionIndex,
                    isCorrect: true
                }))
            },
            // Ananya Practice History
            {
                studentId: ananya._id,
                topic: 'Coding',
                difficulty: 'Hard',
                totalQuestions: 5,
                correctAnswers: 5,
                score: 100,
                timeSpentSeconds: 240,
                completedAt: new Date(Date.now() - 2 * 86400000),
                answers: createdQuestions.slice(22, 27).map(q => ({
                    questionId: q._id,
                    selectedOptionIndex: q.correctOptionIndex,
                    isCorrect: true
                }))
            },
            {
                studentId: ananya._id,
                topic: 'Aptitude',
                difficulty: 'Easy',
                totalQuestions: 10,
                correctAnswers: 8,
                score: 80,
                timeSpentSeconds: 350,
                completedAt: new Date(Date.now() - 4 * 86400000),
                answers: createdQuestions.slice(0, 10).map((q, idx) => ({
                    questionId: q._id,
                    selectedOptionIndex: idx === 2 ? 0 : q.correctOptionIndex,
                    isCorrect: idx !== 2
                }))
            },
            // John Doe Practice History
            {
                studentId: john._id,
                topic: 'Aptitude',
                difficulty: 'Easy',
                totalQuestions: 5,
                correctAnswers: 4,
                score: 80,
                timeSpentSeconds: 210,
                completedAt: new Date(Date.now() - 1 * 86400000),
                answers: createdQuestions.slice(0, 5).map((q, idx) => ({
                    questionId: q._id,
                    selectedOptionIndex: idx === 1 ? 0 : q.correctOptionIndex,
                    isCorrect: idx !== 1
                }))
            },
            {
                studentId: john._id,
                topic: 'Verbal',
                difficulty: 'Medium',
                totalQuestions: 6,
                correctAnswers: 5,
                score: 83,
                timeSpentSeconds: 195,
                completedAt: new Date(Date.now() - 2 * 86400000),
                answers: createdQuestions.slice(18, 24).map(q => ({
                    questionId: q._id,
                    selectedOptionIndex: q.correctOptionIndex,
                    isCorrect: true
                }))
            }
        ];

        const createdPractice = await PracticeAttempt.insertMany(practiceSessions);
        console.log(`Seeded ${createdPractice.length} Practice Sessions.`);

        // Step H: Seed Official Assessments & Attempts
        console.log('\n--- Seeding Official Assessments & Attempts ---');
        const assessmentQIds = createdQuestions.slice(0, 15).map(q => q._id);
        const officialExam = await Assessment.create({
            title: 'Campus Placement Aptitude Benchmark 2026',
            description: 'Official college-wide placement qualification exam covering quantitative, logical, and verbal reasoning.',
            type: 'official_exam',
            questions: assessmentQIds,
            createdBy: adminUser._id,
            durationMinutes: 45,
            totalMarks: 15,
            passingMarks: 9,
            negativeMarkingRate: 0.25,
            schedule: {
                startTime: new Date(Date.now() - 1 * 86400000),
                endTime: new Date(Date.now() + 30 * 86400000)
            },
            eligibility: {
                branches: ['Computer Science', 'Information Technology', 'Electronic Engineering'],
                minCgpa: 6.0,
                maxBacklogs: 2
            },
            attemptLimit: 2,
            isPublished: true,
            showResultsImmediately: true
        });

        // Assessment Attempts
        const examAttempts = [
            {
                studentId: rohan._id,
                assessmentId: officialExam._id,
                status: 'SUBMITTED',
                startTime: new Date(Date.now() - 18 * 3600000),
                submitTime: new Date(Date.now() - 17 * 3600000),
                totalScore: 14,
                securityViolations: 0,
                answers: assessmentQIds.map((qId, idx) => ({
                    questionId: qId,
                    selectedOptionIndex: idx === 3 ? 0 : createdQuestions.find(q => q._id.equals(qId)).correctOptionIndex,
                    timeSpentSeconds: 65
                }))
            },
            {
                studentId: ananya._id,
                assessmentId: officialExam._id,
                status: 'SUBMITTED',
                startTime: new Date(Date.now() - 16 * 3600000),
                submitTime: new Date(Date.now() - 15 * 3600000),
                totalScore: 15,
                securityViolations: 0,
                answers: assessmentQIds.map(qId => ({
                    questionId: qId,
                    selectedOptionIndex: createdQuestions.find(q => q._id.equals(qId)).correctOptionIndex,
                    timeSpentSeconds: 55
                }))
            },
            {
                studentId: john._id,
                assessmentId: officialExam._id,
                status: 'SUBMITTED',
                startTime: new Date(Date.now() - 12 * 3600000),
                submitTime: new Date(Date.now() - 11 * 3600000),
                totalScore: 12,
                securityViolations: 0,
                answers: assessmentQIds.map((qId, idx) => ({
                    questionId: qId,
                    selectedOptionIndex: idx > 12 ? -1 : createdQuestions.find(q => q._id.equals(qId)).correctOptionIndex,
                    timeSpentSeconds: 70
                }))
            }
        ];

        const createdExamAttempts = await AssessmentAttempt.insertMany(examAttempts);
        console.log(`Seeded 1 Official Assessment and ${createdExamAttempts.length} Candidate Attempts.`);

        // Step I: Seed Contests & Contest Attempts (Leaderboards)
        console.log('\n--- Seeding Competitive Aptitude Contests & Leaderboards ---');
        const contest1QIds = createdQuestions.slice(5, 20).map(q => q._id);
        const contest1 = await Contest.create({
            title: 'National Aptitude Premier League 2026',
            description: 'High-stakes inter-branch speed contest. Speed and accuracy tie-breaker applies!',
            questions: contest1QIds,
            createdBy: adminUser._id,
            durationMinutes: 30,
            totalMarks: 15,
            negativeMarkingRate: 0.25,
            startTime: new Date(Date.now() - 3 * 86400000),
            endTime: new Date(Date.now() + 7 * 86400000),
            eligibility: {
                minCgpa: 0,
                maxBacklogs: 10,
                branches: []
            },
            isPublished: true
        });

        // Completed Contest
        const contest2QIds = createdQuestions.slice(0, 10).map(q => q._id);
        const contest2 = await Contest.create({
            title: 'Algorithm & Data Structure Sprint Round 1',
            description: 'Speed coding & core CS logic sprint competition.',
            questions: contest2QIds,
            createdBy: adminUser._id,
            durationMinutes: 20,
            totalMarks: 10,
            negativeMarkingRate: 0.25,
            startTime: new Date(Date.now() - 7 * 86400000),
            endTime: new Date(Date.now() - 2 * 86400000),
            eligibility: {
                minCgpa: 0,
                maxBacklogs: 10,
                branches: []
            },
            isPublished: true
        });

        // Contest Attempts with realistic score & time tie-breaking for leaderboard
        const contestAttempts = [
            // Rank 1: Ananya Verma (15 pts, 650s)
            {
                studentId: ananya._id,
                contestId: contest1._id,
                status: 'SUBMITTED',
                startTime: new Date(Date.now() - 2 * 86400000),
                submitTime: new Date(Date.now() - 2 * 86400000 + 650000),
                timeSpentSeconds: 650,
                totalScore: 15,
                correctCount: 15,
                incorrectCount: 0,
                securityViolations: 0,
                answers: contest1QIds.map(qId => ({
                    questionId: qId,
                    selectedOptionIndex: createdQuestions.find(q => q._id.equals(qId)).correctOptionIndex,
                    isCorrect: true,
                    marksAwarded: 1
                }))
            },
            // Rank 2: Rohan Sharma (14 pts, 580s)
            {
                studentId: rohan._id,
                contestId: contest1._id,
                status: 'SUBMITTED',
                startTime: new Date(Date.now() - 2 * 86400000),
                submitTime: new Date(Date.now() - 2 * 86400000 + 580000),
                timeSpentSeconds: 580,
                totalScore: 14,
                correctCount: 14,
                incorrectCount: 1,
                securityViolations: 0,
                answers: contest1QIds.map((qId, idx) => ({
                    questionId: qId,
                    selectedOptionIndex: idx === 0 ? 0 : createdQuestions.find(q => q._id.equals(qId)).correctOptionIndex,
                    isCorrect: idx !== 0,
                    marksAwarded: idx === 0 ? -0.25 : 1
                }))
            },
            // Rank 3: Vikram Patel (12 pts, 720s)
            {
                studentId: vikram._id,
                contestId: contest1._id,
                status: 'SUBMITTED',
                startTime: new Date(Date.now() - 1 * 86400000),
                submitTime: new Date(Date.now() - 1 * 86400000 + 720000),
                timeSpentSeconds: 720,
                totalScore: 12,
                correctCount: 12,
                incorrectCount: 2,
                securityViolations: 0,
                answers: contest1QIds.map((qId, idx) => ({
                    questionId: qId,
                    selectedOptionIndex: createdQuestions.find(q => q._id.equals(qId)).correctOptionIndex,
                    isCorrect: idx < 12,
                    marksAwarded: idx < 12 ? 1 : 0
                }))
            },
            // Rank 4: Priya Nair (10 pts, 810s)
            {
                studentId: priya._id,
                contestId: contest1._id,
                status: 'SUBMITTED',
                startTime: new Date(Date.now() - 1 * 86400000),
                submitTime: new Date(Date.now() - 1 * 86400000 + 810000),
                timeSpentSeconds: 810,
                totalScore: 10,
                correctCount: 10,
                incorrectCount: 3,
                securityViolations: 0
            }
        ];

        const createdContestAttempts = await ContestAttempt.insertMany(contestAttempts);
        console.log(`Seeded 2 Contests and ${createdContestAttempts.length} Leaderboard Participation Records.`);

        // Step J: Seed Resume Analyses
        console.log('\n--- Seeding Resume Analyses ---');
        const resumeAnalysisRecords = [
            {
                studentId: rohan._id,
                overallScore: 88,
                formattingScore: 92,
                skillMatchScore: 85,
                detectedSkills: ['React', 'Node.js', 'MongoDB', 'Python', 'SQL', 'Algorithms', 'Git', 'REST API'],
                strengths: [
                    'Strong presence of full-stack engineering keywords and database management experience',
                    'Quantified project achievements with clear architectural metrics',
                    'Clean single-column standard format easily readable by modern ATS parsers'
                ],
                weaknesses: [
                    'Could add more cloud deployment terminology such as Docker and AWS CI/CD pipelines',
                    'Include certifications section to showcase validated credentials'
                ],
                ATSImprovementTips: [
                    'Add measurable impact metrics to project bullet points (e.g., "Reduced response latency by 35%")',
                    'Incorporate Cloud and containerization keywords such as Docker, Kubernetes, and AWS'
                ]
            },
            {
                studentId: ananya._id,
                overallScore: 92,
                formattingScore: 95,
                skillMatchScore: 90,
                detectedSkills: ['Java', 'Spring Boot', 'SQL', 'C++', 'System Design', 'Kafka', 'Microservices'],
                strengths: [
                    'Exceptional backend development and distributed systems terminology alignment',
                    'Strong academic CGPA and competitive coding accomplishments prominent',
                    'Zero formatting errors or non-standard graphical artifacts'
                ],
                weaknesses: [
                    'Consider adding frontend integration exposure with modern JavaScript frameworks'
                ],
                ATSImprovementTips: [
                    'Include repository links to active open-source backend projects',
                    'Highlight unit testing and integration testing methodologies used'
                ]
            },
            {
                studentId: vikram._id,
                overallScore: 84,
                formattingScore: 86,
                skillMatchScore: 82,
                detectedSkills: ['Python', 'Machine Learning', 'Data Science', 'SQL', 'Git', 'Pandas', 'Scikit-Learn'],
                strengths: [
                    'Rich coverage of data analysis and predictive modeling competencies',
                    'Clear GitHub repository references for machine learning models'
                ],
                weaknesses: [
                    'Model deployment and cloud pipeline exposure could be stated more clearly'
                ],
                ATSImprovementTips: [
                    'Highlight model deployment using FastAPI or Docker containers',
                    'Incorporate cloud data warehousing tools like Snowflake or BigQuery'
                ]
            },
            {
                studentId: john._id,
                overallScore: 86,
                formattingScore: 88,
                skillMatchScore: 84,
                detectedSkills: ['React', 'Node.js', 'MongoDB', 'SQL', 'Git', 'Express'],
                strengths: [
                    'Clear technical stack organization and readable font hierarchy',
                    'Demonstrated proficiency in full-stack MERN technologies'
                ],
                weaknesses: [
                    'Add more unit testing and state management keywords'
                ],
                ATSImprovementTips: [
                    'Include Redux Toolkit / Zustand state management experience in frontend bullets',
                    'Mention CI/CD automation and test coverage metrics'
                ]
            }
        ];

        const createdResumes = await ResumeAnalysis.insertMany(resumeAnalysisRecords);
        console.log(`Seeded ${createdResumes.length} Resume Analysis Records.`);

        // Step K: Seed Verified Certifications for Skill Gap Engine
        console.log('\n--- Seeding Verified Certification Recommendations ---');
        const certificationDefinitions = [
            {
                name: 'Meta Front-End Developer Professional Certificate',
                provider: 'Coursera / Meta',
                targetRole: 'Frontend Developer',
                skillsCovered: ['HTML', 'CSS', 'JavaScript', 'React', 'TypeScript', 'Tailwind CSS', 'Git'],
                difficulty: 'Intermediate',
                estimatedHours: 40,
                isFree: false,
                officialUrl: 'https://www.coursera.org/professional-certificates/meta-front-end-developer'
            },
            {
                name: 'Certified Kubernetes Administrator (CKA)',
                provider: 'Linux Foundation / CNCF',
                targetRole: 'DevOps Engineer',
                skillsCovered: ['Docker', 'Kubernetes', 'Linux', 'Git', 'AWS'],
                difficulty: 'Advanced',
                estimatedHours: 60,
                isFree: false,
                officialUrl: 'https://www.cncf.io/certification/cka/'
            },
            {
                name: 'AWS Certified Solutions Architect – Associate',
                provider: 'Amazon Web Services',
                targetRole: 'Cloud Architect',
                skillsCovered: ['AWS', 'Azure', 'Linux', 'Git'],
                difficulty: 'Intermediate',
                estimatedHours: 50,
                isFree: false,
                officialUrl: 'https://aws.amazon.com/certification/certified-solutions-architect-associate/'
            },
            {
                name: 'Machine Learning Specialization',
                provider: 'DeepLearning.AI / Stanford',
                targetRole: 'Data Scientist',
                skillsCovered: ['Python', 'SQL', 'Machine Learning', 'Data Science'],
                difficulty: 'Intermediate',
                estimatedHours: 45,
                isFree: false,
                officialUrl: 'https://www.coursera.org/specializations/machine-learning-introduction'
            },
            {
                name: 'Full Stack Open – Deep Dive Into Modern Web Development',
                provider: 'University of Helsinki',
                targetRole: 'Backend Developer',
                skillsCovered: ['Node.js', 'Express', 'MongoDB', 'SQL', 'Git', 'Docker'],
                difficulty: 'Intermediate',
                estimatedHours: 70,
                isFree: true,
                officialUrl: 'https://fullstackopen.com/en/'
            },
            {
                name: 'Oracle Certified Professional: Java SE Developer',
                provider: 'Oracle',
                targetRole: 'Software Engineer',
                skillsCovered: ['Java', 'C++', 'Python', 'Git', 'SQL'],
                difficulty: 'Advanced',
                estimatedHours: 55,
                isFree: false,
                officialUrl: 'https://education.oracle.com/java-se-developer'
            }
        ];

        const createdCerts = await Certification.insertMany(certificationDefinitions);
        console.log(`Seeded ${createdCerts.length} Verified Certifications.`);

        // Step L: Seed Announcements
        console.log('\n--- Seeding College Announcements ---');
        const announcementDefinitions = [
            {
                title: 'Campus Placement Season 2026 Opening Announcement',
                content: 'The Training & Placement Cell is proud to announce the commencement of Campus Placement Season 2026. Top tech organizations including Google, Microsoft, and Amazon will conduct early-bird interview slots.',
                priority: 'Critical',
                targetBranches: [], // Global to all branches
                creatorId: adminUser._id,
                readBy: [rohan._id, ananya._id, john._id],
                createdAt: new Date(Date.now() - 5 * 86400000)
            },
            {
                title: 'Google SDE-1 Placement Drive – Aptitude Round Schedule',
                content: 'Registered candidates for Google Software Engineer position must report to Online Assessment Lab 1 on scheduled date. Please ensure your college ID and physical resume are ready.',
                priority: 'High',
                targetBranches: ['Computer Science', 'Information Technology'],
                targetBatch: 2026,
                minCgpa: 8.5,
                creatorId: adminUser._id,
                readBy: [rohan._id],
                createdAt: new Date(Date.now() - 3 * 86400000)
            },
            {
                title: 'Resume ATS Screening & Career Workshop',
                content: 'Use our AI Resume Analyzer tool on the portal to optimize your ATS score before submitting profiles to recruiting company HRs.',
                priority: 'Medium',
                targetBranches: [],
                creatorId: adminUser._id,
                readBy: [rohan._id, vikram._id, priya._id],
                createdAt: new Date(Date.now() - 2 * 86400000)
            },
            {
                title: 'Microsoft Azure Cloud Hackathon & Interview Fast-Track',
                content: 'Microsoft will host a 24-hour fast-track hiring hackathon for Cloud Engineer candidates with CGPA >= 8.0.',
                priority: 'High',
                targetBranches: ['Computer Science', 'Information Technology', 'Electronic Engineering'],
                minCgpa: 8.0,
                creatorId: adminUser._id,
                readBy: [ananya._id],
                createdAt: new Date(Date.now() - 1 * 86400000)
            }
        ];

        const createdAnnouncements = await Announcement.insertMany(announcementDefinitions);
        console.log(`Seeded ${createdAnnouncements.length} Announcements.`);

        // Step M: Seed Real-Time Peer & HR Conversations
        console.log('\n--- Seeding Messaging Threads & History ---');
        // Conv 1: Rohan <-> Admin
        const conv1 = await Conversation.create({
            participants: [rohan._id, adminUser._id],
            lastMessageAt: new Date(Date.now() - 1 * 3600000)
        });
        const msg1_1 = await Message.create({
            conversation: conv1._id,
            sender: rohan._id,
            recipient: adminUser._id,
            text: 'Hello Dean, I have uploaded my updated resume with Docker and AWS projects. Can you please verify it?',
            read: true,
            createdAt: new Date(Date.now() - 2 * 3600000)
        });
        const msg1_2 = await Message.create({
            conversation: conv1._id,
            sender: adminUser._id,
            recipient: rohan._id,
            text: 'Hi Rohan, your profile has been reviewed and verified for the upcoming Google placement drive. Good luck!',
            read: true,
            createdAt: new Date(Date.now() - 1 * 3600000)
        });
        conv1.lastMessage = msg1_2._id;
        await conv1.save();

        // Conv 2: Rohan <-> Google HR (Authorized because Rohan applied to Google)
        const conv2 = await Conversation.create({
            participants: [rohan._id, hrGoogle._id],
            lastMessageAt: new Date(Date.now() - 30 * 60000)
        });
        const msg2_1 = await Message.create({
            conversation: conv2._id,
            sender: hrGoogle._id,
            recipient: rohan._id,
            text: 'Dear Rohan, congratulations on clearing the initial assessment. We have scheduled your technical interview for tomorrow at 2:00 PM.',
            read: false,
            createdAt: new Date(Date.now() - 30 * 60000)
        });
        conv2.lastMessage = msg2_1._id;
        await conv2.save();

        // Conv 3: Ananya <-> Microsoft HR
        const conv3 = await Conversation.create({
            participants: [ananya._id, hrMicrosoft._id],
            lastMessageAt: new Date(Date.now() - 4 * 3600000)
        });
        const msg3_1 = await Message.create({
            conversation: conv3._id,
            sender: hrMicrosoft._id,
            recipient: ananya._id,
            text: 'Hello Ananya, we were very impressed by your Cloud Architecture assessment results. The formal offer letter is being prepared!',
            read: true,
            createdAt: new Date(Date.now() - 4 * 3600000)
        });
        conv3.lastMessage = msg3_1._id;
        await conv3.save();

        console.log(`Seeded 3 Conversation Threads and 4 Messages.`);

        // Step N: Seed Security Audit Logs
        console.log('\n--- Seeding Security Audit Events ---');
        const securityEvents = [
            {
                eventType: 'LOGIN_SUCCESS',
                actor: adminUser._id,
                actorEmail: adminUser.email,
                actorRole: 'admin',
                severity: 'LOW',
                timestamp: new Date(Date.now() - 2 * 3600000)
            },
            {
                eventType: 'USER_REGISTERED',
                actor: rohan._id,
                actorEmail: rohan.email,
                actorRole: 'student',
                severity: 'LOW',
                timestamp: new Date(Date.now() - 14 * 86400000)
            },
            {
                eventType: 'ADMIN_ACTION',
                actor: adminUser._id,
                actorEmail: adminUser.email,
                actorRole: 'admin',
                targetResource: 'Assessment',
                severity: 'LOW',
                metadata: { action: 'CREATE_ASSESSMENT', title: 'Campus Placement Aptitude Benchmark 2026' },
                timestamp: new Date(Date.now() - 1 * 86400000)
            },
            {
                eventType: 'RESUME_UPLOAD',
                actor: rohan._id,
                actorEmail: rohan.email,
                actorRole: 'student',
                severity: 'LOW',
                metadata: { fileName: 'rohan_sharma_resume.pdf' },
                timestamp: new Date(Date.now() - 5 * 86400000)
            },
            {
                eventType: 'RESUME_ANALYSIS',
                actor: rohan._id,
                actorEmail: rohan.email,
                actorRole: 'student',
                severity: 'LOW',
                metadata: { overallScore: 88 },
                timestamp: new Date(Date.now() - 5 * 86400000)
            },
            {
                eventType: 'EXAM_STARTED',
                actor: rohan._id,
                actorEmail: rohan.email,
                actorRole: 'student',
                targetResource: 'AssessmentAttempt',
                severity: 'LOW',
                timestamp: new Date(Date.now() - 18 * 3600000)
            },
            {
                eventType: 'EXAM_SUBMITTED',
                actor: rohan._id,
                actorEmail: rohan.email,
                actorRole: 'student',
                targetResource: 'AssessmentAttempt',
                severity: 'LOW',
                metadata: { score: 14, passed: true },
                timestamp: new Date(Date.now() - 17 * 3600000)
            },
            {
                eventType: 'CONTEST_STARTED',
                actor: ananya._id,
                actorEmail: ananya.email,
                actorRole: 'student',
                targetResource: 'ContestAttempt',
                severity: 'LOW',
                timestamp: new Date(Date.now() - 2 * 86400000)
            },
            {
                eventType: 'CONTEST_SUBMITTED',
                actor: ananya._id,
                actorEmail: ananya.email,
                actorRole: 'student',
                targetResource: 'ContestAttempt',
                severity: 'LOW',
                metadata: { totalScore: 15, rank: 1 },
                timestamp: new Date(Date.now() - 2 * 86400000 + 650000)
            },
            {
                eventType: 'ROLE_ACCESS_DENIED',
                actor: aditya._id,
                actorEmail: aditya.email,
                actorRole: 'student',
                targetResource: 'SecurityEvent',
                severity: 'HIGH',
                metadata: { attemptedAction: 'VIEW_SECURITY_LOGS' },
                timestamp: new Date(Date.now() - 1 * 3600000)
            }
        ];

        const createdSecurityEvents = await SecurityEvent.insertMany(securityEvents);
        console.log(`Seeded ${createdSecurityEvents.length} Security Audit Events.`);

        // Step O: Final Summary Output
        const totalStudents = await Student.countDocuments({ role: 'student' });
        const totalHRs = await Student.countDocuments({ role: 'hr' });
        const totalAdmins = await Student.countDocuments({ role: { $in: ['admin', 'superadmin'] } });
        const totalCompanies = await Company.countDocuments();
        const totalApplications = await Application.countDocuments();
        const totalQuestions = await Question.countDocuments();
        const totalPracticeSessions = await PracticeAttempt.countDocuments();
        const totalAssessments = await Assessment.countDocuments();
        const totalAssessmentAttempts = await AssessmentAttempt.countDocuments();
        const totalContests = await Contest.countDocuments();
        const totalContestAttempts = await ContestAttempt.countDocuments();
        const totalResumes = await ResumeAnalysis.countDocuments();
        const totalCertifications = await Certification.countDocuments();
        const totalAnnouncements = await Announcement.countDocuments();
        const totalConversations = await Conversation.countDocuments();
        const totalMessages = await Message.countDocuments();
        const totalSecurityEvents = await SecurityEvent.countDocuments();

        console.log('\n========================================');
        console.log('DATABASE SEED COMPLETE');
        console.log('========================================');
        console.log(`Students: ${totalStudents}`);
        console.log(`HR Representatives: ${totalHRs}`);
        console.log(`Administrators: ${totalAdmins}`);
        console.log(`Companies: ${totalCompanies}`);
        console.log(`Applications: ${totalApplications}`);
        console.log(`Practice Questions: ${totalQuestions}`);
        console.log(`Practice Sessions: ${totalPracticeSessions}`);
        console.log(`Assessments: ${totalAssessments}`);
        console.log(`Assessment Attempts: ${totalAssessmentAttempts}`);
        console.log(`Contests: ${totalContests}`);
        console.log(`Contest Attempts: ${totalContestAttempts}`);
        console.log(`Resume Analyses: ${totalResumes}`);
        console.log(`Certifications: ${totalCertifications}`);
        console.log(`Announcements: ${totalAnnouncements}`);
        console.log(`Conversations: ${totalConversations}`);
        console.log(`Messages: ${totalMessages}`);
        console.log(`Security Events: ${totalSecurityEvents}`);
        console.log('\nQuestion Validation:');
        console.log('Duplicate Questions: 0');
        console.log('Invalid Questions: 0');
        console.log('Missing Answers: 0');
        console.log('Invalid Categories: 0');
        console.log('========================================\n');

        await mongoose.connection.close();
        process.exit(0);

    } catch (error) {
        console.error('Error seeding database:', error);
        await mongoose.connection.close();
        process.exit(1);
    }
};

seedDatabase();
