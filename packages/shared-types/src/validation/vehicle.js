import { z } from 'zod';
import { GeoLocationSchema, VehicleCapacitySchema, VehicleTypeSchema, VehicleStatusSchema, RouteInfoSchema, } from './common';
export const VehicleConstraintsSchema = z.object({
    maxDeviationKm: z.number().positive().max(50), // max 50km deviation
    maxDeviationMinutes: z.number().positive().max(120), // max 2 hours deviation
    minTrustScore: z.number().min(0).max(100),
    capacityBuffer: z.number().min(0).max(50), // max 50% buffer
});
export const VehicleSchema = z.object({
    id: z.string().uuid(),
    driverId: z.string().uuid(),
    partnerId: z.string().uuid(),
    type: VehicleTypeSchema,
    licensePlate: z.string().min(1).max(20),
    capacity: VehicleCapacitySchema,
    currentLocation: GeoLocationSchema,
    status: VehicleStatusSchema,
    currentRoute: RouteInfoSchema,
    assignedParcels: z.array(z.string().uuid()),
    trustScore: z.number().min(0).max(100),
    lastLocationUpdate: z.date(),
    createdAt: z.date(),
    updatedAt: z.date(),
});
export const VehicleSearchFiltersSchema = z.object({
    type: z.array(VehicleTypeSchema).optional(),
    status: z.array(VehicleStatusSchema).optional(),
    partnerId: z.string().uuid().optional(),
    region: z.string().optional(),
    minTrustScore: z.number().min(0).max(100).optional(),
    availableCapacity: z.object({
        minWeight: z.number().min(0),
        minVolume: z.number().min(0),
    }).optional(),
});
// Create vehicle validation (without generated fields)
export const CreateVehicleSchema = VehicleSchema.omit({
    id: true,
    createdAt: true,
    updatedAt: true,
    lastLocationUpdate: true,
}).extend({
    assignedParcels: z.array(z.string().uuid()).default([]),
    trustScore: z.number().min(0).max(100).default(50),
});
// Update vehicle validation (partial fields)
export const UpdateVehicleSchema = VehicleSchema.partial().omit({
    id: true,
    createdAt: true,
});
// Vehicle type-specific constraints
export const VehicleTypeConstraintsSchema = z.object({
    '2W': VehicleConstraintsSchema.extend({
        maxDeviationKm: z.number().positive().max(10), // stricter for 2W
        maxDeviationMinutes: z.number().positive().max(30),
        capacityBuffer: z.number().min(10).max(30), // higher buffer for 2W
    }),
    '4W': VehicleConstraintsSchema.extend({
        maxDeviationKm: z.number().positive().max(50),
        maxDeviationMinutes: z.number().positive().max(120),
        capacityBuffer: z.number().min(5).max(20), // lower buffer for 4W
    }),
});
//# sourceMappingURL=vehicle.js.map