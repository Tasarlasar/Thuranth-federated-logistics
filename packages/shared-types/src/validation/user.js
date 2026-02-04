import { z } from 'zod';
import { UserRoleSchema } from './common';
export const PartnerTypeSchema = z.enum(['LOGISTICS_PROVIDER', 'DELIVERY_PARTNER', 'WAREHOUSE_OPERATOR']);
export const PermissionSchema = z.object({
    resource: z.string().min(1).max(100),
    actions: z.array(z.string().min(1).max(50)).min(1),
});
export const UserSchema = z.object({
    id: z.string().uuid(),
    email: z.string().email(),
    firstName: z.string().min(1).max(100),
    lastName: z.string().min(1).max(100),
    role: UserRoleSchema,
    partnerId: z.string().uuid().optional(),
    permissions: z.array(PermissionSchema),
    isActive: z.boolean(),
    lastLoginAt: z.date().optional(),
    createdAt: z.date(),
    updatedAt: z.date(),
});
export const DriverSchema = UserSchema.extend({
    licenseNumber: z.string().min(1).max(50),
    phoneNumber: z.string().regex(/^\+?[1-9]\d{1,14}$/, "Invalid phone number format"),
    vehicleIds: z.array(z.string().uuid()),
    currentVehicleId: z.string().uuid().optional(),
    trustScore: z.number().min(0).max(100),
    isOnDuty: z.boolean(),
}).refine((data) => data.role === 'DRIVER', {
    message: "Driver must have DRIVER role",
    path: ["role"],
});
export const RateCardSchema = z.object({
    serviceType: z.string().min(1).max(100),
    baseRate: z.number().min(0),
    perKmRate: z.number().min(0),
    perKgRate: z.number().min(0),
    currency: z.string().length(3), // ISO currency code
});
export const SLARequirementSchema = z.object({
    metric: z.string().min(1).max(100),
    threshold: z.number().min(0),
    penalty: z.number().min(0),
});
export const ContractDetailsSchema = z.object({
    startDate: z.date(),
    endDate: z.date().optional(),
    serviceLevel: z.string().min(1).max(100),
    rateCard: z.array(RateCardSchema).min(1),
    slaRequirements: z.array(SLARequirementSchema),
}).refine((data) => !data.endDate || data.startDate < data.endDate, {
    message: "Start date must be before end date",
    path: ["endDate"],
});
export const PartnerSchema = z.object({
    id: z.string().uuid(),
    name: z.string().min(1).max(200),
    type: PartnerTypeSchema,
    contactEmail: z.string().email(),
    contactPhone: z.string().regex(/^\+?[1-9]\d{1,14}$/, "Invalid phone number format"),
    address: z.string().min(1).max(500),
    trustScore: z.number().min(0).max(100),
    isActive: z.boolean(),
    contractDetails: ContractDetailsSchema,
    createdAt: z.date(),
    updatedAt: z.date(),
});
// Create user validation (without generated fields)
export const CreateUserSchema = UserSchema.omit({
    id: true,
    lastLoginAt: true,
    createdAt: true,
    updatedAt: true,
}).extend({
    password: z.string().min(8).max(128),
    permissions: z.array(PermissionSchema).default([]),
    isActive: z.boolean().default(true),
});
// Update user validation (partial fields)
export const UpdateUserSchema = UserSchema.partial().omit({
    id: true,
    createdAt: true,
}).extend({
    password: z.string().min(8).max(128).optional(),
});
// Create driver validation
export const CreateDriverSchema = UserSchema.extend({
    licenseNumber: z.string().min(1).max(50),
    phoneNumber: z.string().regex(/^\+?[1-9]\d{1,14}$/, "Invalid phone number format"),
    vehicleIds: z.array(z.string().uuid()).default([]),
    currentVehicleId: z.string().uuid().optional(),
    trustScore: z.number().min(0).max(100).default(50),
    isOnDuty: z.boolean().default(false),
    password: z.string().min(8).max(128),
}).omit({
    id: true,
    lastLoginAt: true,
    createdAt: true,
    updatedAt: true,
}).extend({
    role: z.literal('DRIVER'),
    permissions: z.array(PermissionSchema).default([]),
    isActive: z.boolean().default(true),
});
// Create partner validation (without generated fields)
export const CreatePartnerSchema = PartnerSchema.omit({
    id: true,
    createdAt: true,
    updatedAt: true,
}).extend({
    trustScore: z.number().min(0).max(100).default(50),
    isActive: z.boolean().default(true),
});
// Update partner validation (partial fields)
export const UpdatePartnerSchema = PartnerSchema.partial().omit({
    id: true,
    createdAt: true,
});
//# sourceMappingURL=user.js.map