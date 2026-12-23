import { apiClient } from "@/lib/api/client";
import type { MarketplaceReservation, MarketplaceReservationList, ProductVariant } from "@/features/marketplace/shared";

export interface ReservationQuote {
  productId: string;
  productName: string;
  productSku: string | null;
  unitPricePaise: number;
  quantity: number;
  totalPaise: number;
  advancePercent: number;
  advancePaise: number;
  remainingPaise: number;
  variantName: string | null;
  variantValue: string | null;
  paymentInstructions: {
    upiId: string | null;
    beneficiaryName: string | null;
    paymentInstruction: string | null;
    qrAvailable: boolean;
  };
  seller: {
    businessName: string | null;
    grievanceContact: string | null;
    returnPolicy: string | null;
  };
  paymentProofPurpose: string;
}

export interface ReservationQuoteRequest {
  memberId: string;
  productId: string;
  quantity: number;
  variant?: ProductVariant | null;
}

export interface ReservationCreateRequest extends ReservationQuoteRequest {
  branchId: string;
  paymentMethod: "recorded" | "upi";
  confirmTerms: true;
  idempotencyKey: string;
}

export async function quoteReservation(body: ReservationQuoteRequest): Promise<ReservationQuote> {
  const payload = body.variant ? body : { memberId: body.memberId, productId: body.productId, quantity: body.quantity };
  const response = await apiClient.post<ReservationQuote>("/gym-marketplace/reservations/quote", payload);
  return response.data;
}

export async function createMemberReservation(body: ReservationCreateRequest): Promise<MarketplaceReservation> {
  const { variant, ...rest } = body;
  const response = await apiClient.post<MarketplaceReservation>("/gym-marketplace/reservations", variant ? body : rest);
  return response.data;
}

export async function getGymReservation(reservationId: string): Promise<MarketplaceReservation> {
  const response = await apiClient.get<MarketplaceReservation>(`/gym-marketplace/reservations/${reservationId}`);
  return response.data;
}

export async function markReservationReady(reservationId: string): Promise<MarketplaceReservation> {
  const response = await apiClient.post<MarketplaceReservation>(`/gym-marketplace/reservations/${reservationId}/ready`);
  return response.data;
}

export async function getGymMarketplaceReservations(): Promise<MarketplaceReservationList> {
  const response = await apiClient.get<MarketplaceReservationList>("/gym-marketplace/reservations");
  return response.data;
}

export async function cancelGymMarketplaceReservation(reservationId: string): Promise<MarketplaceReservation> {
  const response = await apiClient.post<MarketplaceReservation>(`/gym-marketplace/reservations/${reservationId}/cancel`);
  return response.data;
}
