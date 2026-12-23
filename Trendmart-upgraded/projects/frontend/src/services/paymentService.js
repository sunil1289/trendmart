import { privateApi, publicApi } from './apiConfig'

export const paymentService = {
  async fetchMethods() {
    const response = await publicApi.get('/payments/methods')
    return response.data
  },

  /** Asks the server to start an eSewa / Khalti payment for an existing order. */
  async initiate({ orderId, method }) {
    const response = await privateApi.post('/payments/initiate', { orderId, method })
    return response.data.payment
  },

  /** Asks the server to re-check a pending payment directly with the gateway. */
  async verify(orderId) {
    const response = await privateApi.post(`/payments/verify/${orderId}`)
    return response.data
  },

  /**
   * Sends the browser to the gateway.
   *  - Khalti: plain redirect to the hosted payment page.
   *  - eSewa: a signed form must be POSTed to eSewa.
   */
  redirectToGateway(payment) {
    if (payment.method === 'khalti') {
      window.location.assign(payment.paymentUrl)
      return
    }
    const form = document.createElement('form')
    form.method = 'POST'
    form.action = payment.formUrl
    Object.entries(payment.fields).forEach(([name, value]) => {
      const input = document.createElement('input')
      input.type = 'hidden'
      input.name = name
      input.value = value
      form.appendChild(input)
    })
    document.body.appendChild(form)
    form.submit()
  }
}
