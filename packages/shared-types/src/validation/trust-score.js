import { z } from 'zod';
export const EvidenceTypeSchema = z.enum([
    'ON_TIME_DELIVERY',
    'SLA_COMPLIANCE',
    'ACCEPTANCE_RATE',
    'COMPLETION_RATE',
    'CUSTOMER_FEEDBACK',
    'DAMAGE_RATE',
    'RESPONSE_TIME',
    'COMMUNICATION_QUALITY',
]);
export const PerformanceEvidenceSchema = z.object({
    id: z.string().uuid(),
    type: EvidenceTypeSchema,
    value: z.number().min(0).max(100), // normalized to 0-100 scale
    weight: z.number().min(0).max(1),
    timestamp: z.date(),
    description: z.string().min(1).max(500),
    source: z.string().min(1).max(100),
});
export const TrustScoreComponentsSchema = z.object({
    deliveryPerformance: z.number().min(0).max(100),
    reliability: z.number().min(0).max(100),
    quality: z.number().min(0).max(100),
    responsiveness: z.number().min(0).max(100),
}).refine((data) => {
    // Validate weighted average calculation
    const weightedScore = data.deliveryPerformance * 0.4 +
        data.reliability * 0.3 +
        data.quality * 0.2 +
        data.responsiveness * 0.1;
    return weightedScore >= 0 && weightedScore <= 100;
}, {
    message: "Trust score components must result in valid weighted average",
});
export const TrustScoreRecordSchema = z.object({
    id: z.string().uuid(),
    partnerId: z.string().uuid(),
    score: z.number().min(0).max(100),
    components: TrustScoreComponentsSchema,
    calculatedAt: z.date(),
    validUntil: z.date().refine((date) => date > new Date(), {
        message: "Valid until date must be in the future",
    }),
    evidence: z.array(PerformanceEvidenceSchema),
});
export const TrustScoreUpdateSchema = z.object({
    partnerId: z.string().uuid(),
    evidenceType: EvidenceTypeSchema,
    value: z.number().min(0).max(100),
    timestamp: z.date(),
    source: z.string().min(1).max(100),
    description: z.string().max(500).optional(),
});
export const TrustScoreSnapshotSchema = z.object({
    score: z.number().min(0).max(100),
    components: TrustScoreComponentsSchema,
    timestamp: z.date(),
});
export const TrustScoreHistorySchema = z.object({
    partnerId: z.string().uuid(),
    scores: z.array(TrustScoreSnapshotSchema).min(1),
    trend: z.enum(['IMPROVING', 'DECLINING', 'STABLE']),
    averageScore: z.number().min(0).max(100),
    period: z.object({
        start: z.date(),
        end: z.date(),
    }).refine((data) => data.start < data.end, {
        message: "Start date must be before end date",
    }),
});
// Create trust score validation (without generated fields)
export const CreateTrustScoreRecordSchema = TrustScoreRecordSchema.omit({
    id: true,
    calculatedAt: true,
});
// Update trust score validation (partial fields)
export const UpdateTrustScoreRecordSchema = TrustScoreRecordSchema.partial().omit({
    id: true,
    partnerId: true,
    calculatedAt: true,
});
//# sourceMappingURL=trust-score.js.map