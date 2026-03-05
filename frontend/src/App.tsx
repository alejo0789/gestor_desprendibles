import React, { useState } from 'react';
import { api } from './api';
import type { PaymentPeriod, PaymentStubData, PaymentItem } from './types';
import './App.css';

/* -------- Helpers -------- */
const fmt = (v: number) =>
  new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 }).format(v);

const fmtDate = (d: string) =>
  new Date(d).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });

const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

function getQuincena(nnmfecini: string): '1ra Quincena' | '2da Quincena' {
  const d = new Date(nnmfecini);
  return d.getDate() <= 15 ? '1ra Quincena' : '2da Quincena';
}

function groupByMonth(periods: PaymentPeriod[]): { month: number; label: string; items: PaymentPeriod[] }[] {
  const map = new Map<number, PaymentPeriod[]>();
  for (const p of periods) {
    const m = new Date(p.nnmfecini).getMonth();
    if (!map.has(m)) map.set(m, []);
    map.get(m)!.push(p);
  }
  return Array.from(map.entries())
    .map(([m, items]) => ({ month: m, label: MONTH_NAMES[m], items }))
    .sort((a, b) => b.month - a.month);
}

/* -------- PaymentStub Modal -------- */
function PaymentStubModal({ data, onClose }: { data: PaymentStubData; onClose: () => void }) {
  const devengados: PaymentItem[] = data.items.filter(i => i.type === 'Devengado');
  const deducibles: PaymentItem[] = data.items.filter(i => i.type === 'Deducible');
  const maxRows = Math.max(devengados.length, deducibles.length);
  const rows = Array.from({ length: maxRows }, (_, i) => ({ dev: devengados[i], ded: deducibles[i] }));

  return (
    <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-box">

        {/* Acciones arriba - fuera del área de impresión */}
        <div className="modal-top-bar no-print">
          <div className="modal-top-title">Comprobante de Pago · La Fortuna S.A.</div>
          <div className="modal-top-actions">
            <button className="btn-print-sm" onClick={() => window.print()}>🖨 Imprimir</button>
            <button className="btn-close-sm" onClick={onClose}>✕ Cerrar</button>
          </div>
        </div>

        {/* Área imprimible */}
        <div className="stub-print-area">
          <div className="stub-header">
            <div className="stub-header-left">
              <div className="stub-company">LA FORTUNA S.A.</div>
              <div className="stub-period">{data.period_name}</div>
              <div className="stub-employee">{data.employee_id} - {data.employee_name}</div>
              {data.account_number && data.account_number.trim() !== '.' && (
                <div className="stub-account">CUENTA No. {data.account_number}</div>
              )}
              <div className="stub-salary-row">
                <span>SALARIO: <strong>{fmt(data.salary)}</strong></span>
                <span>DÍAS LABORADOS: <strong>{data.days_worked}</strong></span>
              </div>
            </div>
            <div className="stub-header-right">
              <div className="stub-meta-row"><span>Página:</span> <span>1</span></div>
              <div className="stub-meta-row"><span>Período:</span> <span>{fmtDate(data.period_start)} – {fmtDate(data.period_end)}</span></div>
            </div>
          </div>

          <table className="stub-table">
            <thead>
              <tr>
                <th style={{ width: '4%' }}>Cód</th>
                <th style={{ width: '30%', textAlign: 'left' }}>Devengado</th>
                <th style={{ width: '6%' }}>Cant</th>
                <th style={{ width: '10%', textAlign: 'right' }}>Valor</th>
                <th style={{ width: '3%' }}></th>
                <th style={{ width: '4%' }}>Cód</th>
                <th style={{ width: '30%', textAlign: 'left' }}>Deducible</th>
                <th style={{ width: '13%', textAlign: 'right' }}>Valor</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={i}>
                  <td className="stub-col-code">{row.dev ? String(i + 1).padStart(3, '0') : ''}</td>
                  <td className="stub-col-concept">{row.dev?.concept ?? ''}</td>
                  <td className="stub-col-qty">{row.dev?.quantity != null ? row.dev.quantity : ''}</td>
                  <td className="stub-col-value">{row.dev ? fmt(row.dev.total_value) : ''}</td>
                  <td className="stub-col-sep"></td>
                  <td className="stub-col-code">{row.ded ? String(400 + i).padStart(3, '0') : ''}</td>
                  <td className="stub-col-concept">{row.ded?.concept ?? ''}</td>
                  <td className="stub-col-value">{row.ded ? fmt(row.ded.total_value) : ''}</td>
                </tr>
              ))}
              {Array.from({ length: Math.max(0, 5 - maxRows) }).map((_, i) => (
                <tr key={`spacer-${i}`}><td colSpan={8}>&nbsp;</td></tr>
              ))}
            </tbody>
          </table>

          <div className="stub-totals">
            <div className="stub-total-left">
              <span>Total Devengado:</span>
              <strong>{fmt(data.total_devengado)}</strong>
            </div>
            <div className="stub-total-right">
              <span>Total Deducible:</span>
              <strong>{fmt(data.total_deducible)}</strong>
            </div>
          </div>

          <div className="stub-neto-row">
            <div className="stub-signature">
              <div className="stub-signature-line"></div>
              <span>Recibí Conforme</span>
            </div>
            <div className="stub-neto">
              <div className="stub-neto-label">NETO A PAGAR</div>
              <div className="stub-neto-amount">{fmt(data.net_pay)}</div>
            </div>
          </div>

          <div className="stub-footer-meta">
            <span>Fecha Imp: {new Date().toLocaleDateString('es-ES')} {new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}</span>
            <span>Tecnología CÉNTRICA</span>
          </div>
        </div>

      </div>
    </div>
  );
}

/* -------- Main App -------- */
function App() {
  const [employeeId, setEmployeeId] = useState('');
  const [availableYears, setAvailableYears] = useState<number[]>([]);
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number | null>(null); // null = all months
  const [periods, setPeriods] = useState<PaymentPeriod[]>([]);
  const [selectedStub, setSelectedStub] = useState<PaymentStubData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Initial load: get identity and first data
  React.useEffect(() => {
    const init = async () => {
      try {
        const identityStr = localStorage.getItem("identity");
        if (!identityStr) return;
        const identity = JSON.parse(identityStr);

        // Extract cedula from user object or top level (depends on Saman version)
        const cedula = identity.user?.cedula || identity.cedula;

        if (cedula) {
          setEmployeeId(cedula);
          loadEmployeeData(cedula, selectedYear);
        }
      } catch (e) {
        console.error("Error initializing app with identity:", e);
      }
    };
    init();
  }, []);

  const loadEmployeeData = async (id: string, year: number) => {
    setLoading(true);
    setError('');
    try {
      const [years, data] = await Promise.all([
        api.getPaymentYears(id),
        api.getPayments(id, year)
      ]);
      setAvailableYears(years);
      setPeriods(data);
      if (data.length === 0) {
        setError(`No se encontraron pagos registrados para el año ${year}.`);
      }
    } catch (err) {
      console.error(err);
      setError('Error al cargar la información de pagos. Por favor, intente más tarde.');
    } finally {
      setLoading(false);
    }
  };

  const handleYearChange = async (year: number) => {
    setSelectedYear(year);
    setSelectedMonth(null);
    loadEmployeeData(employeeId, year);
  };

  const viewStub = async (periodId: string, claseId: string, fecIni: string) => {
    setLoading(true);
    try {
      const detail = await api.getPaymentDetail(employeeId, periodId, claseId, fecIni);
      setSelectedStub(detail);
    } catch {
      alert('Error al cargar el detalle del pago.');
    } finally {
      setLoading(false);
    }
  };

  // All months that have data (for the pill filter)
  const allGrouped = groupByMonth(periods);
  const availableMonths = allGrouped.map(g => ({ month: g.month, label: g.label }));

  // Filtered groups: if a month is selected, show only that one
  const displayedGroups = selectedMonth !== null
    ? allGrouped.filter(g => g.month === selectedMonth)
    : allGrouped;

  return (
    <div className="app-wrapper">
      <main className="main-content">
        {/* Welcome Section (Removed Search) */}
        <div className="welcome-card no-print">
          <h1>Mis Comprobantes de Pago</h1>
          <p>Consulte y descargue sus desprendibles de nómina seleccionando el año y periodo correspondiente.</p>
        </div>

        {/* Year + Month filters */}
        {availableYears.length > 0 && (
          <div className="filters-container fade-in">
            {/* Year row */}
            <div className="filter-row">
              <span className="filter-label">Año</span>
              <div className="filter-pills">
                {availableYears.map(y => (
                  <button
                    key={y}
                    className={`filter-pill${y === selectedYear ? ' active' : ''}`}
                    onClick={() => handleYearChange(y)}
                    disabled={loading}
                  >
                    {y}
                  </button>
                ))}
              </div>
            </div>

            {/* Month row — only show if there are multiple months */}
            {availableMonths.length > 1 && (
              <div className="filter-row">
                <span className="filter-label">Mes</span>
                <div className="filter-pills">
                  <button
                    className={`filter-pill${selectedMonth === null ? ' active' : ''}`}
                    onClick={() => setSelectedMonth(null)}
                  >
                    Todos
                  </button>
                  {availableMonths.map(({ month, label }) => (
                    <button
                      key={month}
                      className={`filter-pill${month === selectedMonth ? ' active' : ''}`}
                      onClick={() => setSelectedMonth(month)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="error-box fade-in">
            <span>⚠️</span> {error}
          </div>
        )}

        {/* Periods grouped by month */}
        {displayedGroups.length > 0 && (
          <div className="fade-in">
            {displayedGroups.map(({ label, items }) => (
              <div key={label} className="month-group">
                <div className="month-group-title">{label} {selectedYear}</div>
                <div className="period-list">
                  {items.map(p => (
                    <div
                      key={`${p.nnmcodigo}-${p.nnmclasenm}-${p.nnmfecini}`}
                      className="period-card"
                      onClick={() => {
                        // Format date as YYYY-MM-DD
                        const d = new Date(p.nnmfecini);
                        const iso = d.toISOString().split('T')[0];
                        viewStub(p.nnmcodigo, p.nnmclasenm, iso);
                      }}
                      role="button"
                      tabIndex={0}
                      onKeyDown={e => {
                        if (e.key === 'Enter') {
                          const d = new Date(p.nnmfecini);
                          viewStub(p.nnmcodigo, p.nnmclasenm, d.toISOString().split('T')[0]);
                        }
                      }}
                    >
                      <div className="period-card-icon">📄</div>
                      <div className="period-info">
                        <div className="period-name">{p.nnmnombre}</div>
                        <div className="period-dates">
                          {new Date(p.nnmfecini).toLocaleDateString('es-ES')} — {new Date(p.nnmfecfin).toLocaleDateString('es-ES')}
                        </div>
                      </div>
                      <div className="qna-tag">{getQuincena(p.nnmfecini)}</div>
                      <div className="period-badge">Ver →</div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {periods.length === 0 && !loading && !error && (
          <div className="empty-state">
            <div className="icon">🗂️</div>
            <p>Módulo de consulta de nómina</p>
          </div>
        )}
      </main>

      <footer className="site-footer">
        © 2026 La Fortuna S.A. · Tecnología CÉNTRICA
      </footer>

      {selectedStub && (
        <PaymentStubModal data={selectedStub} onClose={() => setSelectedStub(null)} />
      )}

      {/* Loading overlay - shown while fetching details */}
      {loading && !selectedStub && (
        <div className="loading-overlay">
          <div className="loading-card">
            <div className="loading-spinner"></div>
            <p className="loading-text">Cargando información...</p>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
