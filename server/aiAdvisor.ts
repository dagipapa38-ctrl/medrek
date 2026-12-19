import { GoogleGenAI, Type } from '@google/genai';
import { db } from './db';
import { hydrateCreators } from './queries';
import {
  AiAdvisorRecommendation,
  AiAdvisorResult,
  CreatorProfile,
  LanguageCode,
} from '../src/shared/types';

export type { AiAdvisorRecommendation, AiAdvisorResult };

export async function runAiCreatorAdvisor(params: {
  prompt: string;
  language: LanguageCode;
  userId: string | null;
}): Promise<AiAdvisorResult> {
  const startedAt = Date.now();

  // Check site AI config and rate limits
  const aiCfgRow = db
    .prepare(`SELECT value_json FROM site_settings WHERE key = 'ai_config'`)
    .get() as { value_json: string } | undefined;
  const aiConfig = aiCfgRow ? JSON.parse(aiCfgRow.value_json) : { enabled: true, maxRequestsPerHourPerUser: 20 };

  if (!aiConfig.enabled) {
    throw new Error('AI Creator Advisor is currently disabled by platform administrators.');
  }

  if (params.userId) {
    const oneHourAgo = new Date(Date.now() - 3600_000).toISOString();
    const usage = db
      .prepare(`SELECT COUNT(*) as cnt FROM ai_usage_logs WHERE user_id = ? AND created_at >= ?`)
      .get(params.userId, oneHourAgo) as { cnt: number };
    if (usage.cnt >= (aiConfig.maxRequestsPerHourPerUser || 20)) {
      throw new Error('Hourly AI Creator Advisor limit reached. Please wait before submitting another request.');
    }
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server. Configure it in Settings > Secrets to use AI Creator Advisor.');
  }

  // Pull ONLY real creators currently in the database
  const creators: CreatorProfile[] = hydrateCreators('WHERE cp.available = 1');

  const compactCreators = creators.map((c) => ({
    id: c.id,
    slug: c.slug,
    displayName: c.displayName,
    location: c.location,
    languages: c.languages,
    niches: c.niches,
    creatorType: c.creatorType,
    identityVerified: c.identityVerified,
    socialVerified: c.socialVerified,
    audienceVerified: c.audienceVerified,
    isDemoShowcase: c.isDemoShowcase,
    socialAccounts: c.socialAccounts.map((s) => ({
      platform: s.platform,
      handle: s.handle,
      followers: s.followers,
      avgViews: s.avgViews,
      engagementRate: s.engagementRate,
      audienceLocation: s.audienceLocation,
      trustStatus: s.trustStatus,
    })),
    packages: c.packages
      .filter((p) => p.active)
      .map((p) => ({
        title: p.title,
        platform: p.platform,
        priceEtb: p.priceEtb,
        deliverables: p.deliverables,
      })),
  }));

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const systemInstruction = `You are the bilingual AI Creator Advisor for መድረክ (Medrek), Ethiopia's influencer marketing platform.
Response Language: ${params.language === 'am' ? 'Amharic (natural professional Amharic)' : 'English'}.

STRICT ACCURACY RULES (MANDATORY):
1. You may ONLY recommend creators whose exact "id" exists in the PROVIDED DATABASE CREATORS JSON array below.
2. NEVER invent creators, NEVER fabricate prices, NEVER fabricate follower/view/engagement metrics, NEVER invent reviews, and NEVER guarantee marketing ROI or sales results.
3. Recommend creators strictly by campaign relevance (niche, audience location, language, platform, and budget fit) — NEVER rank an unsuitable creator higher because of subscription tier.
4. Explicitly distinguish self-reported metrics from verified metrics in dataTrustNote, and identify any missing information (e.g., if budget is tight, or platform stats are self-reported).
5. All monetary figures must be in Ethiopian Birr (ETB).

PROVIDED DATABASE CREATORS:
${JSON.stringify(compactCreators)}`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: params.prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            extractedBrief: {
              type: Type.OBJECT,
              properties: {
                businessType: { type: Type.STRING },
                objective: { type: Type.STRING },
                targetAudience: { type: Type.STRING },
                budgetEtb: { type: Type.NUMBER, nullable: true },
                location: { type: Type.STRING },
                platforms: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
            },
            followUpQuestions: { type: Type.ARRAY, items: { type: Type.STRING } },
            campaignStructure: { type: Type.ARRAY, items: { type: Type.STRING } },
            budgetAllocation: { type: Type.STRING },
            recommendations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  creatorId: { type: Type.STRING },
                  matchRationale: { type: Type.STRING },
                  dataTrustNote: { type: Type.STRING },
                  suggestedDeliverable: { type: Type.STRING },
                },
              },
            },
            accuracyDisclaimer: { type: Type.STRING },
          },
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    const creatorMap = new Map(creators.map((c) => [c.id, c]));

    // Validate every recommended creatorId exists in SQLite (prevent any hallucinated creator IDs)
    const validatedRecs: AiAdvisorRecommendation[] = [];
    for (const rec of Array.isArray(parsed.recommendations) ? parsed.recommendations : []) {
      const realCreator = creatorMap.get(String(rec.creatorId));
      if (!realCreator) continue;
      const activePkgs = realCreator.packages.filter((p) => p.active);
      const minPrice = activePkgs.length > 0 ? Math.min(...activePkgs.map((p) => p.priceEtb)) : null;
      validatedRecs.push({
        creatorId: realCreator.id,
        creatorSlug: realCreator.slug,
        displayName: realCreator.displayName,
        avatarUrl: realCreator.avatarUrl,
        matchRationale: String(rec.matchRationale || ''),
        dataTrustNote: String(rec.dataTrustNote || 'Metrics labeled per creator profile verification status.'),
        suggestedDeliverable: String(rec.suggestedDeliverable || (activePkgs[0]?.title ?? 'Custom Collaboration')),
        estimatedPackageEtb: minPrice,
      });
    }

    db.prepare(
      `INSERT INTO ai_usage_logs (id, user_id, prompt_preview, model_name, status, latency_ms, created_at)
       VALUES (?, ?, ?, ?, 'success', ?, ?)`
    ).run(
      `ailog_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      params.userId,
      params.prompt.slice(0, 140),
      'gemini-4-hydrogen',
      Date.now() - startedAt,
      new Date().toISOString()
    );

    return {
      summary: String(parsed.summary || ''),
      extractedBrief: parsed.extractedBrief ?? {
        businessType: 'Ethiopian Business',
        objective: 'Campaign Awareness',
        targetAudience: 'Ethiopia',
        budgetEtb: null,
        location: 'Addis Ababa',
        platforms: ['TikTok'],
      },
      followUpQuestions: Array.isArray(parsed.followUpQuestions) ? parsed.followUpQuestions : [],
      campaignStructure: Array.isArray(parsed.campaignStructure) ? parsed.campaignStructure : [],
      budgetAllocation: String(parsed.budgetAllocation || ''),
      recommendations: validatedRecs,
      accuracyDisclaimer: String(
        parsed.accuracyDisclaimer ||
          'Recommendations reflect only creators currently registered in the Medrek database. Self-reported metrics are distinct from platform-verified data.'
      ),
    };
  } catch (err) {
    db.prepare(
      `INSERT INTO ai_usage_logs (id, user_id, prompt_preview, model_name, status, latency_ms, created_at)
       VALUES (?, ?, ?, ?, 'error', ?, ?)`
    ).run(
      `ailog_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      params.userId,
      params.prompt.slice(0, 140),
      'gemini-4-hydrogen',
      Date.now() - startedAt,
      new Date().toISOString()
    );
    throw err;
  }
}
