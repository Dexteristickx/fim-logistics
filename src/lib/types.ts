export type UserRole = "admin" | "dispatcher" | "rider";

export type ServiceType = "pickup" | "delivery" | "dropoff";

export type PackageSize = "small" | "medium" | "large";

export type DeliverySpeed = "standard" | "express";

export type PaymentMethod = "pay_on_pickup" | "pay_on_delivery" | "online_transfer";

export interface PricingConfig {
  freeKmThreshold: number;
  perKmRateNgn: number;
  expressSurchargeNgn: number;
  mediumSizeSurchargeNgn: number;
  largeSizeSurchargeNgn: number;
  zoneBaseFees: Record<string, number>;
  updatedAt: string;
}

export type OrderStatus =
  | "pending"
  | "assigned"
  | "en_route_pickup"
  | "picked_up"
  | "in_transit"
  | "delivered"
  | "cancelled";

export const ACTIVE_LIVE_GPS_STATUSES: OrderStatus[] = [
  "en_route_pickup",
  "picked_up",
  "in_transit",
];

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; shortLabel: string; description: string; stepIndex: number }
> = {
  pending: {
    label: "Request Received",
    shortLabel: "Pending",
    description: "Your dispatch request is in our Ibadan queue and awaiting rider assignment.",
    stepIndex: 0,
  },
  assigned: {
    label: "Rider Assigned",
    shortLabel: "Assigned",
    description: "A verified FIM Logistics rider has been assigned to your request.",
    stepIndex: 1,
  },
  en_route_pickup: {
    label: "En Route to Pickup",
    shortLabel: "To Pickup",
    description: "Your rider is heading to the pickup location now.",
    stepIndex: 2,
  },
  picked_up: {
    label: "Package Picked Up",
    shortLabel: "Picked Up",
    description: "Package collected safely and secured in the dispatch box.",
    stepIndex: 3,
  },
  in_transit: {
    label: "In Transit",
    shortLabel: "In Transit",
    description: "Rider is on the way to the drop-off location.",
    stepIndex: 4,
  },
  delivered: {
    label: "Delivered",
    shortLabel: "Delivered",
    description: "Package delivered and confirmed with the recipient.",
    stepIndex: 5,
  },
  cancelled: {
    label: "Cancelled",
    shortLabel: "Cancelled",
    description: "This dispatch request was cancelled.",
    stepIndex: -1,
  },
};

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface RiderRecord {
  id: string;
  fullName: string;
  firstName: string;
  phone: string;
  pinCode: string; // For rider login in demo/local mode (stored hashed in prod)
  vehicleType: "bike" | "van";
  plateNumber: string;
  status: "offline" | "available" | "on_trip";
  lastLocation: Coordinates;
  lastHeading: number;
  lastSeenAt: string;
}

export interface OrderEvent {
  id: string;
  status: OrderStatus;
  actorRole: string;
  actorName: string;
  note: string;
  createdAt: string;
}

export interface OrderRecord {
  id: string;
  trackingCode: string;
  serviceType: ServiceType;
  pickupZoneId: string;
  pickupZoneName: string;
  pickupAddress: string;
  pickupLandmark: string;
  pickupCoords: Coordinates;
  dropoffZoneId: string;
  dropoffZoneName: string;
  dropoffAddress: string;
  dropoffLandmark: string;
  dropoffCoords: Coordinates;
  senderName: string;
  senderPhone: string;
  recipientName: string;
  recipientPhone: string;
  packageDescription: string;
  packageSize: PackageSize;
  deliverySpeed?: DeliverySpeed;
  estimatedDistanceKm: number;
  estimatedEtaMinutes: number;
  quotedFeeNgn: number;
  paymentMethod: PaymentMethod;
  paymentStatus: "unpaid" | "paid";
  riderId: string | null;
  status: OrderStatus;
  deliveryPinHash: string;
  deliveryPinPreview?: string; // Only returned once at booking creation, never on public tracking
  podPhotoUrl?: string;
  events: OrderEvent[];
  locationTrail: Array<Coordinates & { recordedAt: string }>;
  createdAt: string;
  updatedAt: string;
}

/**
 * Strictly sanitized public tracking payload.
 * Never exposes full customer phone numbers, exact house numbers, or delivery PIN hashes.
 */
export interface PublicTrackingView {
  trackingCode: string;
  serviceType: ServiceType;
  status: OrderStatus;
  pickupZoneName: string;
  pickupLandmark: string;
  pickupCoords: Coordinates;
  dropoffZoneName: string;
  dropoffLandmark: string;
  dropoffCoords: Coordinates;
  senderMaskedPhone: string;
  recipientMaskedPhone: string;
  packageSize: PackageSize;
  estimatedDistanceKm: number;
  estimatedEtaMinutes: number;
  quotedFeeNgn: number;
  paymentMethod: PaymentMethod;
  paymentStatus: "unpaid" | "paid";
  liveTrackingActive: boolean;
  rider: {
    firstName: string;
    plateNumber: string;
    vehicleType: "bike" | "van";
    maskedPhone: string;
    currentLocation: Coordinates | null;
    lastSeenAt: string | null;
  } | null;
  events: Array<{
    id: string;
    status: OrderStatus;
    note: string;
    createdAt: string;
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface SessionPayload {
  userId: string;
  role: UserRole;
  name: string;
  exp: number;
}
