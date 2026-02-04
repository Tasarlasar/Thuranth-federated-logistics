import { z } from 'zod';
// Common validation schemas
export const GeoLocationSchema = z.object({
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    accuracy: z.number().positive().optional(),
    timestamp: z.date().optional(),
});
export const AddressSchema = z.object({
    street: z.string().min(1).max(255),
    city: z.string().min(1).max(100),
    state: z.string().min(1).max(100),
    postalCode: z.string().min(1).max(20),
    country: z.string().min(1).max(100),
    coordinates: GeoLocationSchema.optional(),
});
export const DimensionsSchema = z.object({
    length: z.number().positive(),
    width: z.number().positive(),
    height: z.number().positive(),
});
export const VehicleCapacitySchema = z.object({
    maxWeight: z.number().positive(),
    maxVolume: z.number().positive(),
    currentWeight: z.number().min(0),
    currentVolume: z.number().min(0),
}).refine((data) => data.currentWeight <= data.maxWeight, {
    message: "Current weight cannot exceed max weight",
    path: ["currentWeight"],
}).refine((data) => data.currentVolume <= data.maxVolume, {
    message: "Current volume cannot exceed max volume",
    path: ["currentVolume"],
});
export const RouteInfoSchema = z.object({
    waypoints: z.array(GeoLocationSchema).min(2),
    estimatedDuration: z.number().positive(),
    estimatedDistance: z.number().positive(),
    lastUpdated: z.date(),
});
export const CostSavingsSchema = z.object({
    fuelSavings: z.number().min(0),
    timeSavings: z.number().min(0),
    carbonReduction: z.number().min(0),
    operationalCost: z.number(),
});
export const RiskProfileSchema = z.object({
    slaRisk: z.number().min(0).max(1),
    capacityRisk: z.number().min(0).max(1),
    routeRisk: z.number().min(0).max(1),
    trustRisk: z.number().min(0).max(1),
    overallRisk: z.number().min(0).max(1),
});
// Enum schemas
export const ParcelPrioritySchema = z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']);
export const ParcelStatusSchema = z.enum(['PENDING', 'ASSIGNED', 'IN_TRANSIT', 'DELIVERED', 'FAILED']);
export const VehicleTypeSchema = z.enum(['2W', '4W']);
export const VehicleStatusSchema = z.enum(['IDLE', 'ACTIVE', 'MAINTENANCE', 'OFFLINE']);
export const DecisionTypeSchema = z.enum(['APPROVE', 'REJECT', 'PENDING']);
export const UserRoleSchema = z.enum(['DISPATCHER', 'DRIVER', 'ADMIN', 'PARTNER']);
export const PaginationParamsSchema = z.object({
    page: z.number().int().positive(),
    limit: z.number().int().positive().max(100),
    sortBy: z.string().optional(),
    sortOrder: z.enum(['ASC', 'DESC']).optional(),
});
export const ApiResponseSchema = (dataSchema) => z.object({
    success: z.boolean(),
    data: dataSchema.optional(),
    error: z.string().optional(),
    timestamp: z.date(),
});
export const PaginatedResponseSchema = (itemSchema) => z.object({
    items: z.array(itemSchema),
    total: z.number().int().min(0),
    page: z.number().int().positive(),
    limit: z.number().int().positive(),
    totalPages: z.number().int().min(0),
});
//# sourceMappingURL=common.js.map