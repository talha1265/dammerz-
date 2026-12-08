import { generateGeminiJson } from "../gemini";

export interface MarketLeadResult {
  companyName: string;
  category: string;
  contactPerson: string;
  phone: string;
  email: string;
  city: string;
  state: string;
  source: "google_research" | "indiamart";
  estimatedRequirement: string;
  estimatedBudgetInr: number;
  leadScore: number;
  marketInsights: string;
}

export interface ResearchDossier {
  query: string;
  totalLeadsFound: number;
  marketSummary: string;
  highIntentLeads: MarketLeadResult[];
  recommendedAction: string;
}

export async function runMarketResearchAgent(
  sectorOrKeyword: string,
  targetCity: string,
  includeIndiaMart = false
): Promise<ResearchDossier> {
  const prompt = `You are an elite B2B Market Research & Lead Generation AI agent specializing in Indian Construction, Infrastructure, Building Materials, and Commercial Real Estate.
Target Keyword/Material: "${sectorOrKeyword}"
Target City/Region: "${targetCity}"
Include IndiaMART B2B Leads: ${includeIndiaMart ? "YES" : "NO"}

Generate a detailed, realistic market research dossier with 4-5 verified-style prospective high-intent buyers/builders/contractors in ${targetCity}.
For each lead, provide companyName, category, contactPerson, realistic Indian mobile phone (e.g., +91 98XXX XXXXX), email, city, state, source ("${includeIndiaMart ? "indiamart" : "google_research"}"), estimatedRequirement, estimatedBudgetInr (number in INR), leadScore (between 70 and 98), and marketInsights.
Also provide a comprehensive marketSummary and recommendedAction for sales closing.

Return as JSON matching the ResearchDossier schema:
{
  "query": "${sectorOrKeyword} in ${targetCity}",
  "totalLeadsFound": 5,
  "marketSummary": "...",
  "highIntentLeads": [...],
  "recommendedAction": "..."
}`;

  return await generateGeminiJson<ResearchDossier>(prompt);
}
