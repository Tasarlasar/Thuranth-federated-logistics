import { z } from 'zod';
import { DecisionTypeSchema, CostSavingsSchema, RiskProfileSchema } from './common';
export const ConstraintResultSchema = z.object({
    constraint: z.string().min(1),
    status: z.enum(['PASS', 'FAIL', 'WARNING']),
    value: z.number(),
    threshold: z.number(),
    message: z.string().min(1),
});
export const ConstraintAnalysisSchema = z.object({
    capacityCheck: ConstraintResultSchema,
    slaCheck: ConstraintResultSchema,
    deviationCheck: ConstraintResultSchema,
    trustScoreCheck: ConstraintResultSchema,
    overallResult: z.enum(['PASS', 'FAIL']),
});
export const ConsolidationRequestSchema = z.object({
    parcelId: z.string().uuid(),
    requestedBy: z.string().uuid(),
    priority: z.number().int().min(1).max(10),
    maxDeviationKm: z.number().positive().max(50).optional(),
    maxDeviationMinutes: z.number().positive().max(120).optional(),
    requiredBy: z.date().optional(),
});
export const ConsolidationDecisionSchema = z.object({
    id: z.string().uuid(),
    requestId: z.string().uuid(),
    parcelId: z.string().uuid(),
    vehicleId: z.string().uuid().nullable(),
    decision: DecisionTypeSchema,
    confidenceScore: z.number().min(0).max(100),
    constraintAnalysis: ConstraintAnalysisSchema,
    estimatedSavings: CostSavingsSchema.optional(),
    riskAssessment: RiskProfileSchema,
    shadowMode: z.boolean(),
    createdAt: z.date(),
    approvedAt: z.date().optional(),
    executedAt: z.date().optional(),
});
export const ConsolidationDecisionRecordSchema = z.object({
    id: z.string().uuid(),
    parcelId: z.string().uuid(),
    vehicleId: z.string().uuid().nullable(),
    requestedBy: z.string().uuid(),
    approvedBy: z.string().uuid().nullable(),
    decision: DecisionTypeSchema,
    constraintAnalysis: ConstraintAnalysisSchema,
    confidenceScore: z.number().min(0).max(100),
    overrideReason: z.string().max(500).nullable(),
    shadowMode: z.boolean(),
    executedAt: z.date().nullable(),
    createdAt: z.date(),
});
export const DecisionSearchFiltersSchema = z.object({
    decision: z.array(DecisionTypeSchema).optional(),
    dateRange: z.object({
        start: z.date(),
        end: z.date(),
    }).refine((data) => data.start < data.end, {
        message: "Start date must be before end date",
    }).optional(),
    parcelId: z.string().uuid().optional(),
    vehicleId: z.string().uuid().optional(),
    requestedBy: z.string().uuid().optional(),
    approvedBy: z.string().uuid().optional(),
    shadowMode: z.boolean().optional(),
});
// Create decision validation (without generated fields)
export const CreateConsolidationDecisionSchema = ConsolidationDecisionSchema.omit({
    id: true,
    createdAt: true,
    approvedAt: true,
    executedAt: true,
});
// Update decision validation (partial fields)
export const UpdateConsolidationDecisionSchema = ConsolidationDecisionSchema.partial().omit({
    id: true,
    createdAt: true,
});
//# sourceMappingURL=decision.js.map