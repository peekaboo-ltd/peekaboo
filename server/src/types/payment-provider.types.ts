// Payment providers. WAJUB is the only active gateway. MVEND, PAYPACK,
// URUBUTO and KPAY are retired; the members stay so historical rows in the
// varchar provider column keep mapping to the enum.
export enum PaymentProvider {
  WAJUB = 'WAJUB',
  MVEND = 'MVEND',
  PAYPACK = 'PAYPACK',
  URUBUTO = 'URUBUTO',
  KPAY = 'KPAY',
}

// Mobile-money rails offered to payers. Each maps to a Wajub channel
// (MOMO -> rw.mtn, AIRTEL_MONEY -> rw.airtel); Wajub rejects a number that
// belongs to the other network.
export enum PaymentChannel {
  MOMO = 'MOMO',
  AIRTEL_MONEY = 'AIRTEL_MONEY',
}
