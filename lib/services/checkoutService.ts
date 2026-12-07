export interface StartCheckoutOptions {
  startDate?: string
  endDate?: string
  pickupLocation?: string
  returnLocation?: string
  successUrl?: string
  cancelUrl?: string
  customerEmail?: string
}

export interface CheckoutSessionResponse {
  url: string
}

class CheckoutService {
  async createCheckoutSession(
    vehicleId: string,
    options?: StartCheckoutOptions
  ): Promise<CheckoutSessionResponse> {
    const response = await fetch('/api/checkout/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ vehicleId, ...options }),
    })

    if (!response.ok) {
      // Code traduit par le bouton de réservation (checkout.errors.*)
      throw new Error(response.status === 409 ? 'unavailable' : 'failed')
    }

    return response.json()
  }
}

export const checkoutService = new CheckoutService()

