const{ GoogleGenAI, Type} = require("@google/genai");
const {z} = require("zod");
const env = require('../config/env');
const ApiError = require('../utils/ApiError');

const ai = env.geminiApiKey ?  new GoogleGenAI({
    apiKey: env.geminiApiKey
  
}) : null;

const responseSchema = {
    type: Type.OBJECT,
    required: ['atsScore', 'scoreBreakdown', 'issues', 'strengths', 'bulletRewrites', 'keywordsPresent', 'keywordsMissing', 'summary'],
    properties:{
        atsScore: {type: Type.NUMBER, description: 'ATS - readiness score from 0 to 100'},
        scoreBreakdown: {
            type: Type.OBJECT,
            required: ['keywords', 'formatting', 'impact', 'clarity'],
            properties: {
                keywords: {type: Type.NUMBER, minimum: 0, maximum: 25},
                formatting: {type: Type.NUMBER, minimum: 0, maximum: 25},
                impact: {type: Type.NUMBER, minimum: 0, maximum: 25},
                clarity: {type: Type.NUMBER, minimum: 0, maximum: 25},
            }
        },
        issues: {
            type: Type.ARRAY,
            description: ' Exaclty 5 prioritized issuees',
            items: {
                type: Type.OBJECT,
                required: ['title', 'severity', 'explantion', 'fix'],
                properties: {
                    title: {type: Type.STRING},
                    severity: {type: Type.STRING, enum: ['low', 'medium', 'high']},
                    explantion: {type: Type.STRING},
                    fix: {type: Type.STRING},
                }
            }
        },
        strengths: {
            type: Type.ARRAY,
            description: 'Exactly 5 prioritized strengths',
            items: {
                type: Type.OBJECT,
                required: ['title', 'evidence'],
                properties: {
                    title: {type: Type.STRING},
                    evidence: {type: Type.STRING},
                }   
            }
        },
        bulletRewrites: {
            type: Type.ARRAY,
            description: 'Exactly 5 bullet rewrites',
            items: {
                type: Type.OBJECT,
                required: ['sections', 'original', 'rewritten', 'rationale'],
                properties: {
                    sections: {type:Type.STRING},
                    original: {type:Type.STRING},
                    rewritten: {type:Type.STRING},
                    rationale: {type:Type.STRING}
                }
            }
        },
        keywordsPresent: {
            type: Type.ARRAY,
            description: 'List of keywords present in the resume',
            items: {type: Type.STRING}
        },
        keywordsMissing: {
            type: Type.ARRAY,
            description: 'List of keywords missing from the resume',
            items: {type: Type.STRING}
        },
        summary: {type: Type.STRING, description: 'Summary of the analysis'}


    }

};

const analysisValidator = z.object({
    atsScore: z.number().min(0).max(100),
    scoreBreakdown: z.object({
        keywords: z.number().min(0).max(25),
        formatting: z.number().min(0).max(25),
        impact: z.number().min(0).max(25),
        clarity: z.number().min(0).max(25),
    }),
    issues: z.array(z.object({
        title: z.string(),
        severity: z.enum(['low', 'medium', 'high']),
        explanation: z.string(),
        fix: z.string(),
    })).length(5),
    strengths: z.array(z.object({
        title: z.string(),
        evidence: z.string(),
    })).length(5),
    bulletRewrites: z.array(z.object({
        original: z.string(),
        rewritten: z.string(),
        rationale: z.string(),
    })).length(5),
    keywordsPresent: z.array(z.string()),
    keywordsMissing: z.array(z.string()),
    summary: z.string().description('Summary of the analysis'),
});

const buildPrompt = ({rawText, targetRole}) => {
    return[
        'You are a junior software engineer with experience in resume analysis and optimization. You have been tasked with analyzing a resume for a specific target role. Your goal is to provide a comprehensive analysis that includes an ATS score, a breakdown of the score, identification of issues and strengths, bullet point rewrites, and a summary of your findings.',
        targetRole ? `The target role for this analysis is: ${targetRole}` : 'No specific target role provided.',
         `You are an expert resume reviewer. You will be provided with a resume and a target role. Your task is to analyze the resume and provide a detailed analysis based on the following criteria:
1. ATS Score: Provide a score from 0 to 100 indicating how well the resume is optimized for Applicant Tracking Systems (ATS).
2. Score Breakdown: Break down the ATS score into four categories: keywords, formatting, impact, and clarity. Each category should be scored from 0 to 25. 
3. Issues: Identify exactly 5 issues with the resume. For each issue, provide a title, severity (low, medium, high), a detailed explanation of the issue, and a suggested fix.
4. Strengths: Identify exactly 5 strengths of the resume. For each strength, provide a title and evidence supporting why it is a strength.
5. Bullet
    Rewrites: Provide exactly 5 bullet point rewrites. For each rewrite, provide the original bullet point, the rewritten version, and a rationale for the change.
6. Keywords Present: List all the keywords present in the resume that are relevant to the target role.
7. Keywords Missing: List all the keywords that are relevant to the target role but are missing from the resume.
8. Summary: Provide a concise summary of the overall analysis, highlighting key findings and recommendations.`,

"Resume Text: ",
"-------------",
  rawText,
 "-------------"
    ].join("\n");
}

async function callGemini(prompt) {
    const result  = await ai.models.generateContent({
        model: 'env.geminiModel',
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        config:{
            responseMimeType: 'application/json',
            responseSchema: responseSchema,
            temperature: 0.4,
        }
    });
    
    const text = typeof result?.text === "function" ? result.text() : null;
    if(!text){
        throw new ApiError(500, 'Invalid response from Gemini API');
    }
    return {
        text,
        usage: result.usageMetadata || {},
    };

}

async function analyzeResume({rawText, targetRole}) {
    if(!ai){
        throw new ApiError(500, 'Gemini API key is not configured');
    }
    const prompt = buildPrompt({rawText, targetRole});
    let lastError = null;
    for (let attempt = 0; attempt <= 3; attempt++) {
        try {
            const {text, usage} = await callGemini(prompt);
            const parsed = JSON.parse(text);
            const validationResult = analysisValidator.parse(parsed);
            
            return {
                analysis: validationResult,
                model: 'env.geminiModel',
                promptTokens: usage.promptTokens || 0,
                responseTokens: usage.responseTokens || 0,
            };
        } catch (error) {
            lastError = error;
            if (attempt === 2) break;
        }
    }
    throw ApiError.internal('Failed to analyze resume after multiple attempts', lastError);
}

module.exports = {
    analyzeResume,
};