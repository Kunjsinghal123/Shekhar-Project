import { api } from '../../lib/api-client';

// Matches backend CommunicationChannel enum exactly
export type CommunicationChannel = 'WHATSAPP' | 'EMAIL' | 'SMS';

// Matches backend CommunicationStatus enum exactly
export type CommunicationStatus = 'SENT' | 'FAILED' | 'PENDING';

export interface InvoiceCommunication {
  id: number;
  invoiceId: number;
  channel: CommunicationChannel;
  recipient: string | null;
  responseMessage: string | null;
  status: CommunicationStatus;
  sentAt: string | null;
  createdAt: string;
  invoice?: {
    id: number;
    invoiceNumber: string;
    grandTotal: number;
    status: string;
    customer?: { id: number; name: string; phone: string; email: string } | null;
  } | null;
}

export interface CreateInvoiceCommunicationDto {
  invoiceId: number;
  channel: CommunicationChannel;
  recipient?: string;
  status?: CommunicationStatus;
  responseMessage?: string;
}

export interface UpdateInvoiceCommunicationDto {
  status?: CommunicationStatus;
  sentAt?: string;
}

export const invoiceCommunicationsApi = {
  getAll: async (invoiceId?: number) => {
    const res = await api.get('/invoice-communications', {
      params: invoiceId ? { invoiceId } : undefined,
    });
    return res.data;
  },
  getOne: async (id: number) => {
    const res = await api.get(`/invoice-communications/${id}`);
    return res.data;
  },
  create: async (data: CreateInvoiceCommunicationDto) => {
    const res = await api.post('/invoice-communications', data);
    return res.data;
  },
  update: async (id: number, data: UpdateInvoiceCommunicationDto) => {
    const res = await api.patch(`/invoice-communications/${id}`, data);
    return res.data;
  },
  delete: async (id: number) => {
    const res = await api.delete(`/invoice-communications/${id}`);
    return res.data;
  },
};