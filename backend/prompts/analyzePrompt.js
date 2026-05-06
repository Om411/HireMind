import { PromptTemplate } from "@langchain/core/prompts";

/**
 * Prompt that instructs Gemini to return ONLY a valid JSON object.
 * Inputs: {context} — retrieved resume chunks, {jobDescription} — the JD.
 */
export const analyzePrompt = PromptTemplate.fromTemplate(`
You are an expert ATS (Applicant Tracking System) and career coach AI.
Your task is to analyze the candidate's resume against the provided job description.

RESUME CONTEXT (relevant chunks):
{context}

JOB DESCRIPTION:
{jobDescription}

INSTRUCTIONS:
- Carefully compare the resume against the job description.
- Identify strengths, weaknesses, keyword matches, and gaps.
- Be specific, actionable, and professional.
- Return ONLY a single valid JSON object — no markdown fences, no extra text, no explanation.

JSON SCHEMA (respond with exactly this structure):
{{
  "overall_match_score": <number 0-100 representing how well the resume matches the JD>,
  "strengths": [<3 to 5 specific strengths derived from the resume relevant to the JD>],
  "weaknesses": [<3 to 5 gaps or areas for improvement>],
  "matching_keywords": [<keywords/skills present in both resume and JD>],
  "missing_keywords": [<important keywords/skills in JD not found in resume>],
  "ats_score": <number 0-100 representing ATS compatibility based on keyword density and formatting signals>,
  "top_recommendation": "<single most impactful action the candidate should take>"
}}
`);
