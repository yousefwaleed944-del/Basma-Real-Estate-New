export type PropertyPurpose = "sale" | "rent";
export type PropertyStatus = "available" | "reserved" | "sold" | "rented";

export type PropertyType =
  | "apartment"
  | "villa"
  | "duplex"
  | "penthouse"
  | "townhouse"
  | "twin-house"
  | "commercial"
  | "land";

export type FinishingType =
  | "core-and-shell"
  | "semi-finished"
  | "finished"
  | "furnished";

export type PaymentSystem = "cash" | "installments" | "cash-or-installments";

export type Property = {
  id: string;
  title: string;
  location: string;
  price: number;
  area: number;
  bedrooms: number;
  image: string;
  purpose: PropertyPurpose;
  type?: PropertyType;
  unitType?: string;
  bathrooms?: number;
  status?: PropertyStatus;
  description?: string;
  images?: string[];
  address?: string;
  finishing?: FinishingType;
  paymentSystem?: PaymentSystem;
  paymentPlan?: string;
  deliveryDate?: string;
  projectId?: string;
  projectName?: string;
  stage?: string;
  model?: string;
  featured?: boolean;
  createdAt?: string;
};
