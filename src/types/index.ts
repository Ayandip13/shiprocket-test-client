export type UserRole = 'buyer' | 'seller' | 'admin';
export type OperatingMode = 'mock' | 'live_readonly' | 'live_write';

export interface SavedAddress {
  _id: string;
  label: string;
  contactName: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string;
  landmark?: string;
  city: string;
  district?: string;
  state: string;
  pincode: string;
  country: string;
  latitude?: number;
  longitude?: number;
  geocodingStatus?: 'unverified' | 'verified' | 'failed';
  isDefault: boolean;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  savedAddresses: SavedAddress[];
}

export interface SellerProfile {
  _id: string;
  userId: string;
  shopName: string;
  shopDescription: string;
  contactEmail: string;
  contactPhone: string;
  contactPerson: string;
  defaultPickupAddressId?: string;
  sellerStatus: string;
  logisticsOnboardingStatus: string;
}

export interface PickupAddress {
  _id: string;
  sellerId: string | { _id: string; shopName: string };
  internalPickupId: string;
  pickupLocationName: string;
  contactName: string;
  phone: string;
  email: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
  providerName: 'mock' | 'shiprocket';
  externalPickupId?: string;
  registrationStatus: 'local_only' | 'registered' | 'failed';
  verificationStatus: 'unverified' | 'verified' | 'rejected';
  registrationError?: string;
}

export interface Product {
  _id: string;
  sellerId: {
    _id: string;
    shopName: string;
    shopDescription?: string;
    contactPerson?: string;
  };
  pickupAddressId: {
    _id: string;
    city: string;
    state: string;
    pincode: string;
    pickupLocationName: string;
    registrationStatus: string;
  };
  title: string;
  author: string;
  description: string;
  isbn: string;
  category: string;
  coverImage: string;
  price: number;
  stock: number;
  condition: 'New' | 'Like New' | 'Good' | 'Acceptable';
  sku: string;
  productWeightGrams: number;
  packedWeightGrams: number;
  packageLengthCm: number;
  packageBreadthCm: number;
  packageHeightCm: number;
  publisher: string;
  publishedYear: number;
  pages: number;
  language: string;
  isFeatured: boolean;
  isActive: boolean;
}

export interface CourierOption {
  courierId: number;
  courierName: string;
  freightCharge: number;
  codCharge: number;
  totalCharge: number;
  estimatedDeliveryDays: number;
  estimatedDeliveryDate: string;
  etdHours?: number;
  codAvailable: boolean;
  transportMode: string;
  rating?: number;
  recommendationTag?: 'CHEAPEST' | 'FASTEST' | 'RECOMMENDED';
  isSimulated: boolean;
}

export interface ShippingQuoteGroup {
  quoteId: string;
  sellerId: string;
  pickupAddressId: string;
  pickupCity: string;
  pickupState: string;
  pickupPincode: string;
  deliveryPincode: string;
  parcelDetails: {
    weightGrams: number;
    weightKg: number;
    lengthCm: number;
    breadthCm: number;
    heightCm: number;
    declaredValue: number;
  };
  serviceable: boolean;
  couriers: CourierOption[];
  expiresAt: string;
  mode: OperatingMode;
  provider: 'mock' | 'shiprocket';
}

export interface LogisticsConfig {
  provider: 'mock' | 'shiprocket';
  mode: OperatingMode;
  shiprocketMode?: OperatingMode;
  porterMode?: OperatingMode;
  shiprocketEnabled?: boolean;
  porterEnabled?: boolean;
  hyperlocalMaxDistanceKm?: number;
  hyperlocalRoutingMode?: 'offer_both' | 'prefer_porter' | 'porter_only_local';
  liveWritesEnabled: boolean;
  quoteTtlSeconds: number;
  shiprocketConfigured: boolean;
}

export interface NormalizedDeliveryOption {
  quoteId: string;
  provider: 'shiprocket' | 'porter';
  serviceType: 'HYPERLOCAL_EXPRESS' | 'STANDARD_COURIER';
  serviceName: string;
  courierId: number | null;
  vehicleType?: string | null;
  currency: 'INR';
  estimatedChargePaise: number;
  freightChargePaise: number;
  codChargePaise: number;
  distanceKm: number | null;
  distanceSource: string;
  estimatedPickupAt: string | null;
  estimatedDeliveryAt: string | null;
  estimatedDeliveryDate: string | null;
  estimatedTransitMinutes: number | null;
  estimatedTotalMinutes: number | null;
  estimatedDeliveryDays: number | null;
  supportsCOD: boolean;
  transportMode: string;
  recommendationTags: string[];
  expiresAt: string;
  isMock: boolean;
  availabilityStatus: 'AVAILABLE' | 'UNAVAILABLE';
}

export interface UnifiedQuoteGroup {
  unifiedQuoteId: string;
  legacyShippingQuoteId: string | null;
  sellerId: string;
  sellerName: string;
  sellerPreparationMinutes: number;
  pickupAddressId: string;
  pickupCity: string;
  pickupState: string;
  pickupPincode: string;
  deliveryPincode: string;
  deliveryCity: string;
  distanceKm: number | null;
  distanceSource: string;
  parcelDetails: {
    weightGrams: number;
    weightKg: number;
    lengthCm: number;
    breadthCm: number;
    heightCm: number;
    declaredValue: number;
  };
  eligibility: {
    porter: { eligible: boolean; reasonCode: string; explanation: string; mode: string };
    shiprocket: { eligible: boolean; reasonCode: string; explanation: string; mode: string };
  };
  routingMode: string;
  serviceable: boolean;
  options: NormalizedDeliveryOption[];
  providerErrors: Array<{ provider: string; message: string }>;
  expiresAt: string;
}

