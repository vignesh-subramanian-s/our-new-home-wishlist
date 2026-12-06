export type PurchaseMode = 'online' | 'offline' | 'both';

export type CoverageType = 'full' | 'partial';

export type GiftMethod = 'cash' | 'gift-card' | 'direct-purchase';

export type RelationshipGroup =
  | "Bride's Family"
  | "Groom's Family"
  | "Bride's Friend"
  | "Groom's Friend"
  | 'Colleague'
  | 'Family Friend / Neighbor'
  | 'Other';

export type ItemCategory =
  | 'Music & Hobbies'
  | 'Tech & Workspace'
  | 'Kitchen & Appliances'
  | 'Home & Living'
  | 'Bedroom & Comfort';

export type IllustrationKind =
  | 'guitar'
  | 'monitor'
  | 'coffee'
  | 'washer'
  | 'dining'
  | 'lamp'
  | 'airfryer'
  | 'generic';

export interface Contribution {
  id: string;
  guestName: string;
  relationshipGroup: RelationshipGroup;
  relationshipDetail?: string;
  coverageType: CoverageType;
  giftMethod: GiftMethod;
  amount: number;
  contactOptional?: string;
  message?: string;
  createdAt: string;
}

export interface WishlistItem {
  id: string;
  title: string;
  subtitle: string;
  category: ItemCategory;
  price: number;
  priceNote?: string;
  purchaseMode: PurchaseMode;
  onlineUrl?: string;
  storeName?: string;
  offlineAddress?: string;
  offlineHours?: string;
  imageUrl?: string;
  illustration: IllustrationKind;
  coupleNote: string;
  featured?: boolean;
  contributions: Contribution[];
}

export interface CoupleSettings {
  coupleTitle: string;
  weddingDate: string; // ISO YYYY-MM-DD
  welcomeMessage: string;
  newHomeCity: string;
  cashOrUpiNote: string;
  giftCardNote: string;
  currency: 'INR' | 'USD';
}

export interface RegistryState {
  version: number;
  settings: CoupleSettings;
  items: WishlistItem[];
}
