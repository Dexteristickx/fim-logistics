import { DeliverySpeed, PricingConfig } from "./types";

export interface IbadanZone {
  id: string;
  name: string;
  areaHint: string;
  lat: number;
  lng: number;
  baseFeeNgn: number;
}

export const IBADAN_CENTER = { lat: 7.3775, lng: 3.947 };

export const IBADAN_BOUNDS = {
  minLat: 7.15,
  maxLat: 7.6,
  minLng: 3.7,
  maxLng: 4.15,
};

export const IBADAN_ZONES: IbadanZone[] = [
  { id: "bodija", name: "Bodija", areaHint: "Old & New Bodija, Awolowo Ave", lat: 7.4209, lng: 3.9082, baseFeeNgn: 1500 },
  { id: "ui-samonda", name: "UI / Samonda", areaHint: "University of Ibadan, Ventura, Sango", lat: 7.4417, lng: 3.9001, baseFeeNgn: 1600 },
  { id: "agodi-gra", name: "Agodi GRA / Secretariat", areaHint: "Agodi Gate, Parliament Rd", lat: 7.4055, lng: 3.9165, baseFeeNgn: 1500 },
  { id: "mokola", name: "Mokola / Dugbe", areaHint: "Mokola Roundabout, Dugbe, Cocoa House", lat: 7.3964, lng: 3.8869, baseFeeNgn: 1500 },
  { id: "jericho", name: "Jericho / Iyaganku", areaHint: "Jericho GRA, Onireke, Alesinloye", lat: 7.3921, lng: 3.8685, baseFeeNgn: 1600 },
  { id: "ring-road", name: "Ring Road", areaHint: "MKO Abiola Way, Mobil, Palms Mall", lat: 7.3596, lng: 3.8674, baseFeeNgn: 1600 },
  { id: "oluyole", name: "Oluyole Estate", areaHint: "Oluyole Main, Akala Expressway", lat: 7.3512, lng: 3.8482, baseFeeNgn: 1800 },
  { id: "challenge", name: "Challenge / Molete", areaHint: "Challenge Roundabout, Felele, Orita", lat: 7.3435, lng: 3.8825, baseFeeNgn: 1600 },
  { id: "akobo", name: "Akobo / Bashorun", areaHint: "General Gas, Kolapo Ishola, Ojurin", lat: 7.4342, lng: 3.9478, baseFeeNgn: 1900 },
  { id: "iwo-road", name: "Iwo Road / Idi-Ape", areaHint: "Iwo Road Interchange, Basorun", lat: 7.4024, lng: 3.9422, baseFeeNgn: 1700 },
  { id: "eleyele", name: "Eleyele / Ologuneru", areaHint: "Eleyele Roundabout, Benjamin, Ologuneru", lat: 7.4198, lng: 3.8548, baseFeeNgn: 1900 },
  { id: "apata", name: "Apata / Omi-Adio", areaHint: "Apata Market, Wire & Cable, NNPC", lat: 7.3792, lng: 3.8295, baseFeeNgn: 2000 },
  { id: "new-garage", name: "New Garage / Akala Way", areaHint: "New Garage, Podo, Odo-Ona", lat: 7.3264, lng: 3.8758, baseFeeNgn: 1900 },
  { id: "ojoo", name: "Ojoo / Moniya", areaHint: "Ojoo Motor Park, Akinyele, Moniya", lat: 7.4685, lng: 3.9142, baseFeeNgn: 2200 },
];

export function getZoneById(id: string): IbadanZone | undefined {
  return IBADAN_ZONES.find((z) => z.id === id);
}

export function haversineKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number }
): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function getDefaultPricingConfig(): PricingConfig {
  const zoneBaseFees: Record<string, number> = {};
  for (const z of IBADAN_ZONES) {
    zoneBaseFees[z.id] = z.baseFeeNgn;
  }
  return {
    freeKmThreshold: 3,
    perKmRateNgn: 180,
    expressSurchargeNgn: 700,
    mediumSizeSurchargeNgn: 300,
    largeSizeSurchargeNgn: 700,
    zoneBaseFees,
    updatedAt: new Date().toISOString(),
  };
}

export function calculateDeliveryQuote(params: {
  pickupZoneId: string;
  dropoffZoneId: string;
  pickupCoords?: { lat: number; lng: number };
  dropoffCoords?: { lat: number; lng: number };
  packageSize: "small" | "medium" | "large";
  serviceType: "pickup" | "delivery" | "dropoff";
  deliverySpeed?: DeliverySpeed;
  pricing?: PricingConfig;
}): {
  estimatedDistanceKm: number;
  estimatedEtaMinutes: number;
  baseFeeNgn: number;
  distanceFeeNgn: number;
  sizeFeeNgn: number;
  speedFeeNgn: number;
  quotedFeeNgn: number;
} {
  const pricing = params.pricing ?? getDefaultPricingConfig();
  const pickupZone = getZoneById(params.pickupZoneId) ?? IBADAN_ZONES[0];
  const dropoffZone = getZoneById(params.dropoffZoneId) ?? IBADAN_ZONES[5];

  const pCoords = params.pickupCoords ?? { lat: pickupZone.lat, lng: pickupZone.lng };
  const dCoords = params.dropoffCoords ?? { lat: dropoffZone.lat, lng: dropoffZone.lng };

  // Urban road factor ~1.32x straight-line distance in Ibadan
  const straightKm = haversineKm(pCoords, dCoords);
  const roadKm = Math.max(1.2, Number((straightKm * 1.32).toFixed(1)));

  const pickupBase = pricing.zoneBaseFees[pickupZone.id] ?? pickupZone.baseFeeNgn;
  const dropoffBase = pricing.zoneBaseFees[dropoffZone.id] ?? dropoffZone.baseFeeNgn;
  const baseFeeNgn = Math.round((pickupBase + dropoffBase) / 2);

  const distanceFeeNgn = Math.max(
    0,
    Math.round((roadKm - pricing.freeKmThreshold) * pricing.perKmRateNgn)
  );
  const sizeFeeNgn =
    params.packageSize === "large"
      ? pricing.largeSizeSurchargeNgn
      : params.packageSize === "medium"
        ? pricing.mediumSizeSurchargeNgn
        : 0;
  const speedFeeNgn =
    params.deliverySpeed === "express" ? pricing.expressSurchargeNgn : 0;

  // Round up cleanly to nearest ₦100
  const raw = baseFeeNgn + distanceFeeNgn + sizeFeeNgn + speedFeeNgn;
  const quotedFeeNgn = Math.ceil(raw / 100) * 100;

  // Average dispatch bike speed in Ibadan traffic ~22 km/h (+ buffer; express is ~30% faster)
  const standardEta = Math.max(20, Math.round((roadKm / 22) * 60 + 12));
  const estimatedEtaMinutes =
    params.deliverySpeed === "express"
      ? Math.max(15, Math.round(standardEta * 0.7))
      : standardEta;

  return {
    estimatedDistanceKm: roadKm,
    estimatedEtaMinutes,
    baseFeeNgn,
    distanceFeeNgn,
    sizeFeeNgn,
    speedFeeNgn,
    quotedFeeNgn,
  };
}

export function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString("en-NG")}`;
}
