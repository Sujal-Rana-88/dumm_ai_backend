import { GoogleGenerativeAI } from "@google/generative-ai";

let genAI;
function ensureClient() {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY missing in .env");
  if (!genAI) genAI = new GoogleGenerativeAI(key);
  return genAI;
}

export function getModel(name = "gemini-1.5-flash") {
  return ensureClient().getGenerativeModel({ model: name });
}

export async function generateDumbAIReply({ system, message, level }) {
  const model = getModel();
  const composed = `${system.trim()}

User message: ${message}
Dumb level: ${level ?? "default"}`;
  const res = await model.generateContent(composed);
  return res.response.text();
}
