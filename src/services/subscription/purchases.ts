// RevenueCat SDK'sının (react-native-purchases) bu uygulamanın kullandığı kısmı. Servis SDK'yı
// doğrudan değil bu arayüzle kullanır; testlerde sahtesi verilir, SDK yoksa `null` verilir.
// Alan adları SDK'nınkilerle aynıdır, böylece gerçek modül olduğu gibi verilebilir.

export interface PurchasesEntitlement {
  identifier: string;
  isActive: boolean;
  willRenew: boolean;
  /** ISO; ömür boyu satın almada `null`. */
  expirationDate: string | null;
  productIdentifier: string;
}

export interface PurchasesCustomerInfo {
  entitlements: { active: Record<string, PurchasesEntitlement | undefined> };
  managementURL: string | null;
}

export interface PurchasesProduct {
  identifier: string;
  /** Mağazanın yerel para birimiyle biçimlendirdiği fiyat (ör. "₺49,99"). */
  priceString: string;
  price: number;
  currencyCode: string;
}

export interface PurchasesPackage {
  identifier: string;
  /** SDK'daki `PACKAGE_TYPE` değeri: `MONTHLY`, `ANNUAL`, `LIFETIME`, `CUSTOM`… */
  packageType: string;
  product: PurchasesProduct;
}

export interface PurchasesOffering {
  identifier: string;
  availablePackages: PurchasesPackage[];
}

export interface PurchasesOfferings {
  current: PurchasesOffering | null;
}

export type CustomerInfoListener = (info: PurchasesCustomerInfo) => void;

export interface PurchasesGateway {
  configure(options: { apiKey: string; appUserID?: string | null }): void;
  isConfigured(): Promise<boolean>;
  isAnonymous(): Promise<boolean>;
  logIn(appUserID: string): Promise<{ customerInfo: PurchasesCustomerInfo }>;
  logOut(): Promise<PurchasesCustomerInfo>;
  getCustomerInfo(): Promise<PurchasesCustomerInfo>;
  addCustomerInfoUpdateListener(listener: CustomerInfoListener): void;
  removeCustomerInfoUpdateListener(listener: CustomerInfoListener): boolean;
  getOfferings(): Promise<PurchasesOfferings>;
  purchasePackage(pkg: PurchasesPackage): Promise<{ customerInfo: PurchasesCustomerInfo }>;
  restorePurchases(): Promise<PurchasesCustomerInfo>;
}

/** SDK'nın satın alma hatasında taşıdığı alanlar. */
export interface PurchasesErrorShape {
  code?: string;
  userCancelled?: boolean | null;
}

/** SDK'daki `PURCHASES_ERROR_CODE` değerlerinden servisin ayrı ele aldıkları. */
export const PURCHASES_ERROR_CODE = {
  PURCHASE_CANCELLED: '1',
  PAYMENT_PENDING: '20',
} as const;
