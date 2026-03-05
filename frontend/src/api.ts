import type { PaymentPeriod, PaymentStubData } from './types';

const API_BASE_URL = 'http://localhost:8000/api/v1';

export const api = {
    getPaymentYears: async (employeeId: string): Promise<number[]> => {
        const response = await fetch(`${API_BASE_URL}/payment-years/${employeeId}`);
        if (!response.ok) throw new Error('Failed to fetch years');
        return response.json();
    },

    getPayments: async (employeeId: string, year: number): Promise<PaymentPeriod[]> => {
        const response = await fetch(`${API_BASE_URL}/list-payments/${employeeId}?year=${year}`);
        if (!response.ok) throw new Error('Failed to fetch payments');
        return response.json();
    },

    getPaymentDetail: async (employeeId: string, periodId: string, claseId: string, fecIni?: string): Promise<PaymentStubData> => {
        const params = new URLSearchParams({
            period_id: periodId,
            clase_id: claseId,
            ...(fecIni ? { fec_ini: fecIni } : {})
        });
        const response = await fetch(`${API_BASE_URL}/payment-detail/${employeeId}?${params.toString()}`);
        if (!response.ok) throw new Error('Failed to fetch payment detail');
        return response.json();
    }
};
