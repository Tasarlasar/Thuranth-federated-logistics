import { z } from 'zod';
import { AddressSchema, DimensionsSchema, ParcelPrioritySchema, ParcelStatusSchema, GeoLocationSchema, } from './common';
export const CustodyTransferTypeSchema = z.enum(['PICKUP', 'DELIVERY', 'CONSOLIDATION', 'RETURN']);
export const CustodyRecordSchema = z.object({
    id: z.string().uuid(),
    parcelId: z.string().uuid(),
    fromEntity: z.string().min(1),
    toEntity: z.string().min(1),
    transferType: CustodyTransferTypeSchema,
    location: GeoLocationSchema,
    timestamp: z.date(),
    signature: z.string().optional(),
    photo: z.string().url().optional(),
    notes: z.string().max(1000).optional(),
    blockchainTxId: z.string().optional(),
});
export const ParcelSchema = z.object({
    id: z.string().uuid(),
    trackingNumber: z.string().min(1).max(50),
    senderId: z.string().uuid(),
    recipientId: z.string().uuid(),
    pickupLocation: AddressSchema,
    deliveryLocation: AddressSchema,
    dimensions: DimensionsSchema,
    weight: z.number().positive().max(1000), // max 1000kg
    slaDeadline: z.date().refine((date) => date > new Date(), {
        message: "SLA deadline must be in the future",
    }),
    priority: ParcelPrioritySchema,
    status: ParcelStatusSchema,
    custodyHistory: z.array(CustodyRecordSchema),
    specialInstructions: z.string().max(500).optional(),
    value: z.number().positive().optional(),
    createdAt: z.date(),
    updatedAt: z.date(),
});
export const ParcelSearchFiltersSchema = z.object({
    status: z.array(ParcelStatusSchema).optional(),
    priority: z.array(ParcelPrioritySchema).optional(),
    dateRange: z.object({
        start: z.date(),
        end: z.date(),
    }).refine((data) => data.start < data.end, {
        message: "Start date must be before end date",
    }).optional(),
    region: z.string().optional(),
    partnerId: z.string().uuid().optional(),
});
// Create parcel validation (without generated fields)
export const CreateParcelSchema = ParcelSchema.omit({
    id: true,
    custodyHistory: true,
    createdAt: true,
    updatedAt: true,
}).extend({
    custodyHistory: z.array(CustodyRecordSchema).default([]),
});
// Update parcel validation (partial fields)
export const UpdateParcelSchema = ParcelSchema.partial().omit({
    id: true,
    createdAt: true,
});
//# sourceMappingURL=parcel.js.map