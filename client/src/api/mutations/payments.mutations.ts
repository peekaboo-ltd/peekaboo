import { createApi } from '@reduxjs/toolkit/query/react';
import { createBaseQuery } from '..';
import type { RefundReason } from '@/types/payment.types';

export const paymentsMutationsApiSlice = createApi({
  reducerPath: 'paymentsMutationsApi',
  baseQuery: createBaseQuery(),
  endpoints: (builder) => ({
    // CREATE PUBLIC PAYMENT (no auth required)
    createPublicPayment: builder.mutation({
      query: (payment) => ({
        url: '/payments/public',
        method: 'POST',
        body: payment,
      }),
    }),

    createPayment: builder.mutation({
      query: (payment) => ({
        url: '/payments',
        method: 'POST',
        body: payment,
      }),
    }),
    adminUpdatePaymentStatus: builder.mutation({
      query: ({ id, status }: { id: string; status: string }) => ({
        url: `/payments/admin/${id}/status`,
        method: 'PATCH',
        body: { status },
      }),
    }),
    adminRefundPayment: builder.mutation({
      query: ({ id, reason, amount }: { id: string; reason: RefundReason; amount?: number }) => ({
        url: `/payments/admin/${id}/refund`,
        method: 'POST',
        body: { reason, amount },
      }),
    }),
  }),
});

export const {
  useCreatePublicPaymentMutation,
  useCreatePaymentMutation,
  useAdminUpdatePaymentStatusMutation,
  useAdminRefundPaymentMutation,
} = paymentsMutationsApiSlice;
