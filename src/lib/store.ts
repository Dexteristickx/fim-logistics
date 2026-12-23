import fs from "fs";
import path from "path";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { OrderRecord, PricingConfig, RiderRecord } from "./types";
import { getDefaultPricingConfig } from "./ibadan-zones";

interface StoreData {
  riders: RiderRecord[];
  orders: OrderRecord[];
  pricing?: PricingConfig;
}

const DATA_DIR = path.join(process.cwd(), "data");
const STORE_PATH = path.join(DATA_DIR, "store.json");

function createSeedData(): StoreData {
  const now = new Date();
  const minsAgo = (m: number) => new Date(now.getTime() - m * 60_000).toISOString();

  const riders: RiderRecord[] = [
    {
      id: "rider-tunde",
      fullName: "Tunde Adeyemi",
      firstName: "Tunde",
      phone: "08034561122",
      pinCode: "1234",
      vehicleType: "bike",
      plateNumber: "OYO-418-FIM",
      status: "on_trip",
      lastLocation: { lat: 7.4012, lng: 3.8925 },
      lastHeading: 215,
      lastSeenAt: minsAgo(1),
    },
    {
      id: "rider-sola",
      fullName: "Sola Ogunleye",
      firstName: "Sola",
      phone: "08057782233",
      pinCode: "2345",
      vehicleType: "bike",
      plateNumber: "OYO-209-FIM",
      status: "available",
      lastLocation: { lat: 7.4175, lng: 3.9112 },
      lastHeading: 90,
      lastSeenAt: minsAgo(3),
    },
    {
      id: "rider-ibrahim",
      fullName: "Ibrahim Musa",
      firstName: "Ibrahim",
      phone: "08129903344",
      pinCode: "3456",
      vehicleType: "bike",
      plateNumber: "OYO-774-FIM",
      status: "available",
      lastLocation: { lat: 7.3621, lng: 3.8714 },
      lastHeading: 45,
      lastSeenAt: minsAgo(4),
    },
  ];

  // Sample active order so the client can test live tracking immediately using FIM-DEMO-2026
  const demoPinHash = bcrypt.hashSync("4829", 10);
  const orders: OrderRecord[] = [
    {
      id: "ord-demo-001",
      trackingCode: "FIM-DEMO-2026",
      serviceType: "delivery",
      pickupZoneId: "bodija",
      pickupZoneName: "Bodija",
      pickupAddress: "14 Awolowo Avenue, Old Bodija, Ibadan",
      pickupLandmark: "Near Bodija Market Junction",
      pickupCoords: { lat: 7.4209, lng: 3.9082 },
      dropoffZoneId: "ring-road",
      dropoffZoneName: "Ring Road",
      dropoffAddress: "28 MKO Abiola Way, Ring Road, Ibadan",
      dropoffLandmark: "Opposite Palms Shopping Mall",
      dropoffCoords: { lat: 7.3596, lng: 3.8674 },
      senderName: "Amina Bello",
      senderPhone: "08031129876",
      recipientName: "Chidi Okafor",
      recipientPhone: "08094456712",
      packageDescription: "Sealed clothing parcel & boutique gift bag",
      packageSize: "medium",
      estimatedDistanceKm: 10.7,
      estimatedEtaMinutes: 26,
      quotedFeeNgn: 3300,
      paymentMethod: "pay_on_delivery",
      paymentStatus: "unpaid",
      riderId: "rider-tunde",
      status: "in_transit",
      deliveryPinHash: demoPinHash,
      events: [
        {
          id: crypto.randomUUID(),
          status: "pending",
          actorRole: "customer",
          actorName: "Amina Bello",
          note: "Dispatch request created (Bodija → Ring Road).",
          createdAt: minsAgo(34),
        },
        {
          id: crypto.randomUUID(),
          status: "assigned",
          actorRole: "admin",
          actorName: "FIM Dispatch Hub",
          note: "Assigned to rider Tunde (OYO-418-FIM).",
          createdAt: minsAgo(29),
        },
        {
          id: crypto.randomUUID(),
          status: "en_route_pickup",
          actorRole: "rider",
          actorName: "Tunde Adeyemi",
          note: "Rider departed for pickup point at Bodija.",
          createdAt: minsAgo(24),
        },
        {
          id: crypto.randomUUID(),
          status: "picked_up",
          actorRole: "rider",
          actorName: "Tunde Adeyemi",
          note: "Package collected and secured in dispatch box.",
          createdAt: minsAgo(12),
        },
        {
          id: crypto.randomUUID(),
          status: "in_transit",
          actorRole: "rider",
          actorName: "Tunde Adeyemi",
          note: "On the way via Mokola–Ring Road corridor.",
          createdAt: minsAgo(9),
        },
      ],
      locationTrail: [
        { lat: 7.4209, lng: 3.9082, recordedAt: minsAgo(12) },
        { lat: 7.411, lng: 3.901, recordedAt: minsAgo(7) },
        { lat: 7.4012, lng: 3.8925, recordedAt: minsAgo(1) },
      ],
      createdAt: minsAgo(34),
      updatedAt: minsAgo(1),
    },
  ];

  return { riders, orders };
}

let memoryStore: StoreData | null = null;

function loadStore(): StoreData {
  if (memoryStore) return memoryStore;
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, "utf8");
      memoryStore = JSON.parse(raw) as StoreData;
      return memoryStore;
    }
  } catch {
    // Fall back to fresh seed if file is corrupt
  }
  memoryStore = createSeedData();
  saveStore(memoryStore);
  return memoryStore;
}

function saveStore(data: StoreData): void {
  memoryStore = data;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), "utf8");
  } catch {
    // In read-only serverless environments without Supabase configured, keep in-memory state
  }
}

export const db = {
  getOrders(): OrderRecord[] {
    return loadStore().orders;
  },
  getOrderByTrackingCode(code: string): OrderRecord | undefined {
    const normalized = code.trim().toUpperCase();
    return loadStore().orders.find((o) => o.trackingCode === normalized);
  },
  getOrderById(id: string): OrderRecord | undefined {
    return loadStore().orders.find((o) => o.id === id);
  },
  addOrder(order: OrderRecord): OrderRecord {
    const data = loadStore();
    data.orders.unshift(order);
    saveStore(data);
    return order;
  },
  updateOrder(id: string, updater: (order: OrderRecord) => OrderRecord): OrderRecord | null {
    const data = loadStore();
    const idx = data.orders.findIndex((o) => o.id === id);
    if (idx === -1) return null;
    data.orders[idx] = updater(data.orders[idx]);
    saveStore(data);
    return data.orders[idx];
  },
  getRiders(): RiderRecord[] {
    return loadStore().riders;
  },
  getRiderById(id: string): RiderRecord | undefined {
    return loadStore().riders.find((r) => r.id === id);
  },
  getRiderByPhone(phone: string): RiderRecord | undefined {
    const clean = phone.replace(/\s+/g, "");
    return loadStore().riders.find((r) => r.phone.replace(/\s+/g, "") === clean);
  },
  addRider(rider: RiderRecord): RiderRecord {
    const data = loadStore();
    data.riders.push(rider);
    saveStore(data);
    return rider;
  },
  updateRider(id: string, updater: (rider: RiderRecord) => RiderRecord): RiderRecord | null {
    const data = loadStore();
    const idx = data.riders.findIndex((r) => r.id === id);
    if (idx === -1) return null;
    data.riders[idx] = updater(data.riders[idx]);
    saveStore(data);
    return data.riders[idx];
  },
  getPricing(): PricingConfig {
    const data = loadStore();
    if (!data.pricing) {
      data.pricing = getDefaultPricingConfig();
      saveStore(data);
    }
    return data.pricing;
  },
  updatePricing(next: Omit<PricingConfig, "updatedAt">): PricingConfig {
    const data = loadStore();
    const updated: PricingConfig = {
      ...next,
      updatedAt: new Date().toISOString(),
    };
    data.pricing = updated;
    saveStore(data);
    return updated;
  },
};
