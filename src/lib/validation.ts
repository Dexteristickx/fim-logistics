import { z } from "zod";
import { IBADAN_BOUNDS, IBADAN_ZONES } from "./ibadan-zones";

const validZoneIds = IBADAN_ZONES.map((z) => z.id);

const nigeriaPhoneSchema = z
  .string()
  .trim()
  .regex(/^(\+?234|0)[789][01]\d{8}$/, "Enter a valid Nigerian phone number (e.g. 08031234567)");

const ibadanCoordsSchema = z.object({
  lat: z.number().min(IBADAN_BOUNDS.minLat).max(IBADAN_BOUNDS.maxLat),
  lng: z.number().min(IBADAN_BOUNDS.minLng).max(IBADAN_BOUNDS.maxLng),
});

export const createOrderSchema = z.object({
  serviceType: z.enum(["pickup", "delivery", "dropoff"]),
  pickupZoneId: z.string().refine((v) => validZoneIds.includes(v), "Invalid pickup zone"),
  pickupAddress: z.string().trim().min(5, "Enter pickup street/house address").max(220),
  pickupLandmark: z.string().trim().min(3, "Enter nearest landmark or bus-stop").max(140),
  pickupCoords: ibadanCoordsSchema.optional(),
  dropoffZoneId: z.string().refine((v) => validZoneIds.includes(v), "Invalid drop-off zone"),
  dropoffAddress: z.string().trim().min(5, "Enter drop-off street/house address").max(220),
  dropoffLandmark: z.string().trim().min(3, "Enter nearest landmark or bus-stop").max(140),
  dropoffCoords: ibadanCoordsSchema.optional(),
  senderName: z.string().trim().min(2, "Enter sender name").max(80),
  senderPhone: nigeriaPhoneSchema,
  recipientName: z.string().trim().min(2, "Enter recipient name").max(80),
  recipientPhone: nigeriaPhoneSchema,
  packageDescription: z.string().trim().min(2, "Describe the item briefly").max(240),
  packageSize: z.enum(["small", "medium", "large"]),
  deliverySpeed: z.enum(["standard", "express"]).default("standard"),
  paymentMethod: z.enum(["pay_on_pickup", "pay_on_delivery", "online_transfer"]),
  turnstileToken: z.string().optional(),
});

export const trackingCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^FIM-[A-Z0-9]{4}-[A-Z0-9]{4}$/, "Tracking code format must be FIM-XXXX-XXXX");

export const adminLoginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(6).max(128),
});

export const riderLoginSchema = z.object({
  phone: nigeriaPhoneSchema,
  pinCode: z.string().trim().regex(/^\d{4,6}$/, "Enter your 4-digit rider PIN"),
});

export const assignRiderSchema = z.object({
  riderId: z.string().min(2).max(64),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum([
    "pending",
    "assigned",
    "en_route_pickup",
    "picked_up",
    "in_transit",
    "delivered",
    "cancelled",
  ]),
  note: z.string().trim().max(240).optional(),
  deliveryPin: z.string().trim().regex(/^\d{4}$/).optional(),
  forceAdminOverride: z.boolean().optional(),
});

export const gpsPingSchema = z.object({
  orderId: z.string().min(2).max(64),
  lat: z.number().min(IBADAN_BOUNDS.minLat).max(IBADAN_BOUNDS.maxLat),
  lng: z.number().min(IBADAN_BOUNDS.minLng).max(IBADAN_BOUNDS.maxLng),
  heading: z.number().min(0).max(360).optional(),
});

export const createRiderSchema = z.object({
  fullName: z.string().trim().min(2).max(80),
  phone: nigeriaPhoneSchema,
  pinCode: z.string().trim().regex(/^\d{4}$/, "PIN must be 4 digits"),
  plateNumber: z.string().trim().min(4).max(20).toUpperCase(),
  vehicleType: z.enum(["bike", "van"]).default("bike"),
});

export const updatePricingSchema = z.object({
  freeKmThreshold: z.number().min(0).max(20),
  perKmRateNgn: z.number().min(0).max(2000),
  expressSurchargeNgn: z.number().min(0).max(10000),
  mediumSizeSurchargeNgn: z.number().min(0).max(5000),
  largeSizeSurchargeNgn: z.number().min(0).max(10000),
  zoneBaseFees: z.record(
    z.string().refine((v) => validZoneIds.includes(v), "Invalid Ibadan zone ID"),
    z.number().min(500).max(25000)
  ),
});
