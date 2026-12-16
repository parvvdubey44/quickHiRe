import { GoogleGenerativeAI } from "@google/generative-ai";
import { getGitHubData } from "./githubService";



const genAI = new GoogleGenerativeAI(import.meta.env.VITE_GEMINI_API_KEY);

export async function scoreCandidate(JD: string, username: string) {
  console.log("KEY:", import.meta.env.VITE_GEMINI_API_KEY);
  const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

  const DATA = await getGitHubData(username);


  const prompt = `Give only 2 lines of description about the candidate,
   ${DATA.consistencyScore} this is the score which is graded out of 100 and tells about how c
   consistent he is make this about 20% of your grading,
   given this job description: ${JD}, and this GitHub profile data: ${JSON.stringify(DATA)},
    Score this developer 0-100 and return ONLY JSON:
    { "score": number, "summary": string }`;

  const result = await model.generateContent(prompt);
  const text = result.response.text();

  try {
    const clean = text.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(clean);
    return parsed;
  } catch (err) {
    console.error("Gemini parse failed:", text);
    return { score: 0, summary: "Parsing failed" }; 
  }
}