const dns = require('dns');

/**
 * Primary Gemini API provider for resume analysis.
 * Uses gemini-1.5-flash with structured JSON output formatting.
 */
const analyzeResume = async (resumeText) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        throw new Error('GEMINI_API_KEY is not defined in environment variables');
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;

    const promptText = `
You are an expert ATS (Applicant Tracking System) resume analyzer.
Analyze the following resume text. Focus on formatting, structural completeness, and skill matching.
Do not hallucinate or add any credentials, names, or experiences that are not explicitly mentioned in the text.

Resume text:
"""
${resumeText}
"""

You must respond strictly with a valid JSON object matching this schema:
{
  "overallScore": <number between 0 and 100>,
  "formattingScore": <number between 0 and 100>,
  "skillMatchScore": <number between 0 and 100>,
  "detectedSkills": [<list of technical and professional skills found in the text>],
  "strengths": [<list of 2-4 strengths found in the resume, max 100 chars each>],
  "weaknesses": [<list of 2-4 weaknesses or missing sections/details, max 100 chars each>],
  "ATSImprovementTips": [<list of 2-4 actionable formatting or keyword tips, max 120 chars each>]
}
`;

    const requestBody = {
        contents: [
            {
                parts: [
                    {
                        text: promptText
                    }
                ]
            }
        ],
        generationConfig: {
            responseMimeType: "application/json"
        }
    };

    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(requestBody)
        });

        if (!response.ok) {
            const errorDetails = await response.text();
            throw new Error(`Gemini API HTTP Error Status: ${response.status} - Details: ${errorDetails}`);
        }

        const data = await response.json();
        
        // Parse the text block response containing JSON
        const rawContent = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!rawContent) {
            throw new Error('Empty response received from Gemini API');
        }

        const parsedJson = JSON.parse(rawContent.trim());

        // Validate basic fields to guarantee schema compliance
        const requiredKeys = ['overallScore', 'formattingScore', 'skillMatchScore', 'detectedSkills', 'strengths', 'weaknesses', 'ATSImprovementTips'];
        for (const key of requiredKeys) {
            if (!(key in parsedJson)) {
                throw new Error(`Invalid Gemini API output: missing schema key '${key}'`);
            }
        }

        return {
            overallScore: Number(parsedJson.overallScore) || 0,
            formattingScore: Number(parsedJson.formattingScore) || 0,
            skillMatchScore: Number(parsedJson.skillMatchScore) || 0,
            detectedSkills: Array.isArray(parsedJson.detectedSkills) ? parsedJson.detectedSkills.map(String) : [],
            strengths: Array.isArray(parsedJson.strengths) ? parsedJson.strengths.map(String) : [],
            weaknesses: Array.isArray(parsedJson.weaknesses) ? parsedJson.weaknesses.map(String) : [],
            ATSImprovementTips: Array.isArray(parsedJson.ATSImprovementTips) ? parsedJson.ATSImprovementTips.map(String) : []
        };

    } catch (err) {
        throw new Error(`Free Gemini Provider failed: ${err.message}`);
    }
};

module.exports = {
    analyzeResume
};
