import React from 'react';
import type { PaymentStubData } from '../types';

interface Props {
    data: PaymentStubData;
    onClose: () => void;
}

export const PaymentStub: React.FC<Props> = ({ data, onClose }) => {
    const formatCurrency = (val: number) =>
        new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(val);

    return (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-[#002147]/80 backdrop-blur-md animate-fade-in">
            <div className="bg-white text-slate-900 w-full max-w-4xl max-h-[95vh] overflow-y-auto rounded-3xl shadow-2xl p-0 font-sans border-t-[8px] border-[#ffcc00] relative">

                {/* Header Section */}
                <div className="bg-[#002147] text-white p-10 flex justify-between items-start relative overflow-hidden">
                    <div className="relative z-10">
                        <h1 className="text-3xl font-black tracking-tighter mb-1">LA FORTUNA S.A.</h1>
                        <p className="text-[#ffcc00] font-bold text-sm tracking-widest uppercase">Comprobante de Pago de Nómina</p>
                    </div>
                    <button
                        onClick={onClose}
                        className="relative z-10 bg-white/10 hover:bg-white/20 text-white p-2 rounded-full transition no-print"
                    >
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                    {/* Decorative pattern */}
                    <div className="absolute top-0 right-0 w-64 h-64 bg-[#ffcc00] opacity-10 rounded-full -translate-y-1/2 translate-x-1/2"></div>
                </div>

                <div className="p-10">
                    {/* Info Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10 bg-slate-50 p-8 rounded-2xl border border-slate-100">
                        <div className="space-y-2">
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Información del Periodo</p>
                            <p className="text-xl font-black text-[#002147]">{data.period_name}</p>
                            <p className="text-slate-600 font-bold">{data.employee_id} — {data.employee_name}</p>
                        </div>
                        <div className="md:text-right space-y-2">
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Detalles del Cargo</p>
                            <p className="text-slate-600">Cuenta: <span className="font-bold text-[#002147]">{data.account_number || 'N/A'}</span></p>
                            <p className="text-slate-600">Salario Base: <span className="font-bold text-[#002147]">{formatCurrency(data.salary)}</span></p>
                            <p className="text-slate-600">Días: <span className="font-bold text-[#002147]">{data.days_worked}</span></p>
                        </div>
                    </div>

                    {/* Tables Section */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 mb-10">
                        {/* Devengados */}
                        <div>
                            <div className="flex justify-between items-center border-b-4 border-emerald-500 pb-3 mb-4">
                                <h3 className="text-lg font-black text-emerald-700 uppercase tracking-tight">Ingresos / Devengados</h3>
                                <span className="bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full text-xs font-bold">+ {formatCurrency(data.total_devengado)}</span>
                            </div>
                            <div className="space-y-3">
                                {data.items.filter(i => i.type === 'Devengado').map((item, idx) => (
                                    <div key={idx} className="flex justify-between items-center group">
                                        <span className="text-slate-600 font-medium group-hover:text-[#002147] transition">{item.concept}</span>
                                        <span className="font-bold text-slate-800">{formatCurrency(item.total_value)}</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Deducibles */}
                        <div>
                            <div className="flex justify-between items-center border-b-4 border-rose-500 pb-3 mb-4">
                                <h3 className="text-lg font-black text-rose-700 uppercase tracking-tight">Descuentos / Deducibles</h3>
                                <span className="bg-rose-100 text-rose-700 px-3 py-1 rounded-full text-xs font-bold">- {formatCurrency(data.total_deducible)}</span>
                            </div>
                            <div className="space-y-3">
                                {data.items.filter(i => i.type === 'Deducible').map((item, idx) => (
                                    <div key={idx} className="flex justify-between items-center group">
                                        <span className="text-slate-600 font-medium group-hover:text-[#002147] transition">{item.concept}</span>
                                        <span className="font-bold text-slate-800">{formatCurrency(item.total_value)}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Summary Section */}
                    <div className="bg-[#002147] rounded-3xl p-8 text-white flex flex-col md:flex-row justify-between items-center gap-6 shadow-xl">
                        <div className="text-center md:text-left">
                            <p className="text-white/60 font-bold uppercase tracking-widest text-xs mb-1">Valor Final Percibido</p>
                            <p className="text-3xl font-black text-[#ffcc00] tracking-tighter">NETO A PAGAR</p>
                        </div>
                        <div className="text-5xl font-black tracking-tighter text-white">
                            {formatCurrency(data.net_pay)}
                        </div>
                    </div>

                    {/* Footer Info */}
                    <div className="mt-12 flex flex-col md:flex-row justify-between items-end gap-10">
                        <div className="w-full md:w-64 border-t-2 border-slate-200 pt-4 text-center">
                            <p className="text-sm font-bold text-slate-400 italic">Recibí Conforme / Firma</p>
                        </div>
                        <div className="text-right text-slate-400 font-bold text-[10px] uppercase tracking-widest">
                            Software: Manager ERP — Fecha Imp: {new Date().toLocaleDateString()}
                        </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="mt-12 flex flex-col sm:flex-row justify-center gap-4 no-print">
                        <button
                            onClick={() => window.print()}
                            className="bg-[#002147] text-white px-8 py-4 rounded-2xl font-black hover:bg-slate-800 transition shadow-lg flex items-center gap-2"
                        >
                            <span>🖨️</span> IMPRIMIR / DESCARGAR PDF
                        </button>
                        <button
                            onClick={onClose}
                            className="bg-slate-100 text-slate-600 px-8 py-4 rounded-2xl font-black hover:bg-slate-200 transition"
                        >
                            CERRAR VISTA
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};
