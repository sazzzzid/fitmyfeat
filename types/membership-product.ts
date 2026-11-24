export interface MembershipProduct {
  id: string;
  name: string;
  pricePaise: number;
  durationDays: number;
  isActive: boolean;
  createdAt: string;
}

export interface MembershipProductsResponse {
  products: MembershipProduct[];
}

export interface CreateMembershipProductRequest {
  name: string;
  pricePaise: number;
  durationDays: number;
  isActive?: boolean;
}

export interface UpdateMembershipProductRequest {
  name?: string;
  pricePaise?: number;
  durationDays?: number;
  isActive?: boolean;
}
