import { generateGeminiJson } from "../gemini";

export interface MetaAdGenerationResult {
  campaignName: string;
  adSetObjective: "LEAD_GENERATION" | "MESSAGES" | "CONVERSIONS";
  platformTargets: string[]; // ["Instagram Feed", "Instagram Reels", "Facebook Feed"]
  hookOptions: string[];
  primaryAdCopy: string;
  headlineVariants: string[];
  callToAction: "GET_QUOTE" | "LEARN_MORE" | "CONTACT_US" | "WHATSAPP_MESSAGE";
  targetAudience: {
    locations: string[];
    ageRange: string;
    interests: string[];
    jobTitles: string[];
  };
  recommendedDailyBudgetInr: number;
  expectedCplInr: string; // e.g., "₹180 - ₹240 per qualified lead"
  metaApiPayloadPreview: Record<string, unknown>;
}

export async function runMetaAdsAgent(
  videoTitleOrUrl: string,
  userPrompt: string,
  cityOrState: string,
  targetBudgetInr = 2000
): Promise<MetaAdGenerationResult> {
  const prompt = `You are an elite Meta Ads Performance Marketing Director specialized in high-ROI Indian Real Estate, Civil Contracting, and Construction Equipment campaigns on Instagram Reels and Facebook.
Creative Asset / Video: "${videoTitleOrUrl}"
Campaign Goal / Prompt: "${userPrompt}"
Target Market: "${cityOrState}"
Daily Budget: ₹${targetBudgetInr}

Create a ready-to-launch Meta Ad campaign structure:
1. campaignName
2. adSetObjective (e.g. "LEAD_GENERATION" or "MESSAGES")
3. platformTargets (e.g. ["Instagram Reels", "Instagram Feed", "Facebook Feed"])
4. hookOptions (3 scroll-stopping hooks in Hindi/English for the first 3 seconds of the reel)
5. primaryAdCopy (emotive, clear, highlighting credibility, on-time delivery, quality, and transparent pricing)
6. headlineVariants (3 punchy headlines with urgency)
7. callToAction ("WHATSAPP_MESSAGE" or "GET_QUOTE")
8. targetAudience (locations, ageRange, interests like "Real Estate Investment", "Civil Engineering", "Luxury Homes", jobTitles)
9. recommendedDailyBudgetInr: ${targetBudgetInr}
10. expectedCplInr: estimated cost per lead
11. metaApiPayloadPreview: a sample JSON structure ready to be submitted to Meta Graph API v20.0 (/act_id/adsets and /act_id/ads).

Return as valid JSON matching the MetaAdGenerationResult schema.`;

  return await generateGeminiJson<MetaAdGenerationResult>(prompt);
}
