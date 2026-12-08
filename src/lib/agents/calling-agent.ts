import { generateGeminiJson } from "../gemini";

export interface CallSimulationResult {
  leadName: string;
  phoneNumber: string;
  callStatus: "completed" | "scheduled" | "busy_no_answer";
  callDurationSeconds: number;
  pitchScript: string;
  transcript: string;
  leadSentiment: "highly_interested" | "warm" | "neutral" | "not_interested";
  aiSummary: string;
  nextSteps: string;
}

export async function runAiCallingAgent(
  leadName: string,
  phoneNumber: string,
  requirement: string,
  companyOffering: string
): Promise<CallSimulationResult> {
  const prompt = `You are a state-of-the-art Autonomous AI B2B Voice Calling Agent operating in India.
You speak polished, persuasive, professional Indian English & polite Hindi phrases where appropriate.
Prospect Name / Company: "${leadName}"
Phone: "${phoneNumber}"
Prospect Requirement: "${requirement}"
Our Offering: "${companyOffering}"

Generate the complete outbound sales call record:
1. "pitchScript": The personalized pitch formulated for this prospect.
2. "callStatus": "completed"
3. "callDurationSeconds": realistic call duration (e.g., 145)
4. "transcript": Realistic, natural dialogue between [AI Agent] and [Prospect]. Prospect asks about pricing, delivery timeline to site, and GST billing. AI agent answers authoritatively.
5. "leadSentiment": "highly_interested" or "warm"
6. "aiSummary": 2-3 sentence executive summary of the conversation.
7. "nextSteps": Concrete next steps (e.g. "Send official quotation on WhatsApp and schedule site visit on Thursday").

Return as valid JSON matching the CallSimulationResult schema.`;

  return await generateGeminiJson<CallSimulationResult>(prompt);
}
