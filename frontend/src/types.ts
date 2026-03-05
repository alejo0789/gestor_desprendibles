export interface PaymentPeriod {
    nnmcodigo: string;
    nnmclasenm: string;
    nnmnombre: string;
    nnmfecini: string;
    nnmfecfin: string;
}

export interface PaymentItem {
    concept: string;
    description?: string;
    quantity?: number;
    unit_value?: number;
    total_value: number;
    type: 'Devengado' | 'Deducible';
}

export interface PaymentStubData {
    id: string;
    period_name: string;
    period_start: string;
    period_end: string;
    employee_name: string;
    employee_id: string;
    account_number?: string;
    salary: number;
    days_worked: number;
    items: PaymentItem[];
    total_devengado: number;
    total_deducible: number;
    net_pay: number;
}
