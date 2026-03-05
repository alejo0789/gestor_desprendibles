from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
import oracledb
import os
from dotenv import load_dotenv
from typing import List, Optional
from pydantic import BaseModel
from datetime import date

# Load environment variables from parent dir
env_path = os.path.join(os.path.dirname(__file__), "..", ".env")
load_dotenv(env_path)

app = FastAPI(title="Gestor Documental API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def get_db():
    conn = oracledb.connect(
        user=os.getenv("ORACLE_USER"),
        password=os.getenv("ORACLE_PASSWORD"),
        host=os.getenv("ORACLE_HOST"),
        port=int(os.getenv("ORACLE_PORT")),
        service_name=os.getenv("ORACLE_SERVICE")
    )
    try:
        yield conn
    finally:
        conn.close()

class PaymentItem(BaseModel):
    concept: str
    description: Optional[str]
    quantity: Optional[float]
    unit_value: Optional[float]
    total_value: float
    type: str # 'Devengado' or 'Deducible'

class PaymentStub(BaseModel):
    id: str
    period_name: str
    period_start: date
    period_end: date
    employee_name: str
    employee_id: str
    account_number: Optional[str]
    salary: float
    days_worked: int
    items: List[PaymentItem]
    total_devengado: float
    total_deducible: float
    net_pay: float

@app.get("/")
def read_root():
    return {"message": "Gestor Documental API is running"}

@app.get("/api/v1/list-payments/{employee_id}", response_model=List[dict])
async def list_payment_periods(
    employee_id: str,
    year: Optional[int] = None,
    db: oracledb.Connection = Depends(get_db)
):
    from datetime import date
    target_year = year if year else date.today().year
    print(f"DEBUG: v1 List request for {employee_id}, year={target_year}")
    cursor = db.cursor()
    # Key insight: NMVFECHA in NMNOMIMOV holds the cut-off date of each payroll run.
    # 1ra quincena → NMVFECHA = day 15.
    # 2da quincena → NMVFECHA = last day of month.
    # We join NMNOMINA to NMNOMIMOV using NNMFECFIN = NMVFECHA so that only quincenas
    # with real movements are included (no "ghost" entries). This also naturally
    # separates 1ra and 2da quincena without needing the NNMFECINI partition.
    query = """
    SELECT TRIM(nnmcodigo) as nnmcodigo, TRIM(nnmclasenm) as nnmclasenm, nnmnombre, nnmfecini, nnmfecfin
    FROM (
        SELECT 
            n.NNMCODIGO, 
            n.NNMCLASENM,
            n.NNMNOMBRE, 
            n.NNMFECINI, 
            n.NNMFECFIN,
            ROW_NUMBER() OVER (
                PARTITION BY TRIM(n.NNMCODIGO), TRIM(n.NNMCLASENM), TRUNC(n.NNMFECFIN)
                ORDER BY CASE WHEN TRIM(n.NNMVINCULA) = :employee_id THEN 1 ELSE 2 END ASC
            ) as rn
        FROM MANAGER.NMNOMINA n
        JOIN MANAGER.NMNOMIMOV m 
            ON  TRIM(m.NMVCLASENM)  = TRIM(n.NNMCLASENM)
            AND TRIM(m.NMVVINCULA)  = :employee_id
            AND m.NMVFECHA BETWEEN n.NNMFECINI AND n.NNMFECFIN + 7
        WHERE TRIM(n.NNMCLASENM) = 'NM01'
          AND EXTRACT(YEAR FROM n.NNMFECINI) = :year
          AND (TRIM(n.NNMVINCULA) = :employee_id OR TRIM(n.NNMVINCULA) = '.' OR n.NNMVINCULA IS NULL)
    ) 
    WHERE rn = 1
    ORDER BY nnmfecini ASC
    """
    cursor.execute(query, {"employee_id": employee_id, "year": target_year})
    columns = [col[0].lower() for col in cursor.description]
    results = []
    for row in cursor.fetchall():
        d = dict(zip(columns, row))
        # Sanitize name: if it says FEBRERO 2025 but the date is 2026, fix it
        if "FEBRERO 2025" in d['nnmnombre'].upper() and d['nnmfecini'].year == 2026:
            d['nnmnombre'] = d['nnmnombre'].upper().replace("FEBRERO 2025", "FEBRERO 2026")
        results.append(d)
    return results

@app.get("/api/v1/payment-years/{employee_id}", response_model=List[int])
async def get_payment_years(employee_id: str, db: oracledb.Connection = Depends(get_db)):
    """Returns the list of years that have NM01 payroll records for the given employee."""
    cursor = db.cursor()
    cursor.execute("""
        SELECT DISTINCT EXTRACT(YEAR FROM n.NNMFECINI) as yr
        FROM MANAGER.NMNOMINA n
        JOIN MANAGER.NMNOMIMOV m ON n.NNMCODIGO = m.NMVCODIGO AND n.NNMCLASENM = m.NMVCLASENM
        WHERE TRIM(m.NMVVINCULA) = :employee_id
          AND TRIM(n.NNMCLASENM) = 'NM01'
          AND (TRIM(n.NNMVINCULA) = :employee_id OR TRIM(n.NNMVINCULA) = '.' OR n.NNMVINCULA IS NULL)
        ORDER BY yr DESC
    """, {"employee_id": employee_id})
    return [int(row[0]) for row in cursor.fetchall()]

@app.get("/api/v1/payment-detail/{employee_id}", response_model=PaymentStub)
async def get_payment_detail(
    employee_id: str,
    period_id: str,
    clase_id: str,
    fec_ini: Optional[str] = None,
    db: oracledb.Connection = Depends(get_db)
):
    print(f"DEBUG: v1 Detail request for {employee_id}, Period: {period_id}, Class: {clase_id}, FecIni: {fec_ini}")
    cursor = db.cursor()
    
    # Build filter: if fec_ini provided, filter by exact start date to distinguish quincenas
    fec_filter = "AND TRUNC(n.NNMFECINI) = TO_DATE(:fec_ini, 'YYYY-MM-DD')" if fec_ini else ""
    params = {"employee_id": employee_id, "period_id": period_id, "clase_id": clase_id}
    if fec_ini:
        params["fec_ini"] = fec_ini

    header_query = f"""
    SELECT * FROM (
        SELECT 
            v.VINNOMBRE as employee_name,
            v.VINCUENTA as account_number,
            v.VINSALEMP as salary,
            n.NNMNOMBRE as period_name,
            n.NNMFECINI as period_start,
            n.NNMFECFIN as period_end,
            (SELECT MAX(NMVDIASLAB) FROM MANAGER.NMNOMIMOV m2 
             WHERE TRIM(m2.NMVVINCULA) = :employee_id 
               AND TRIM(m2.NMVCODIGO) = TRIM(:period_id) 
               AND TRIM(m2.NMVCLASENM) = TRIM(:clase_id)) as days_worked,
            CASE WHEN TRIM(n.NNMVINCULA) = :employee_id THEN 1 ELSE 2 END as priority
        FROM MANAGER.VINCULADO v
        CROSS JOIN MANAGER.NMNOMINA n
        WHERE TRIM(v.VINCEDULA) = :employee_id 
          AND TRIM(n.NNMCODIGO) = TRIM(:period_id) 
          AND TRIM(n.NNMCLASENM) = TRIM(:clase_id)
          AND (TRIM(n.NNMVINCULA) = :employee_id OR TRIM(n.NNMVINCULA) = '.' OR n.NNMVINCULA IS NULL)
          {fec_filter}
        ORDER BY priority ASC
    ) WHERE ROWNUM = 1
    """
    cursor.execute(header_query, params)
    header_row = cursor.fetchone()
    if not header_row:
        print(f"DEBUG: Header not found for {period_id}/{clase_id}")
        raise HTTPException(status_code=404, detail="Payment record not found")
    
    cols = [col[0].lower() for col in cursor.description]
    header = dict(zip(cols, header_row))
    return await process_payment_detail(employee_id, period_id, clase_id, header, cursor)

async def process_payment_detail(employee_id, period_id, clase_id, header, cursor):
    # 2. Get Items (Movements)
    # Filter by NMVFECHA = period_end date to distinguish between quincenas.
    # NMVFECHA holds the cut-off date of each payroll run:
    #   1ra quincena → NMVFECHA = day 15
    #   2da quincena → NMVFECHA = last day of month
    items_query = """
    SELECT 
        c.NCPNOMBRE as concept_name,
        m.NMVDETALLE as detail,
        m.NMVCANTI as quantity,
        m.NMVVALUNI as unit_value,
        m.NMVVALOR as total_value,
        TRIM(c.NCPTIPO) as concept_type
    FROM MANAGER.NMNOMIMOV m
    JOIN MANAGER.NMCONCEPTO c ON m.NMVCONCEPT = c.NCPCODIGO
    WHERE TRIM(m.NMVVINCULA) = :employee_id 
      AND TRIM(m.NMVCLASENM) = TRIM(:clase_id)
      AND m.NMVFECHA BETWEEN TRUNC(:period_start) AND TRUNC(:period_end) + 7
      AND TRIM(c.NCPTIPO) IN ('+', '-')
    ORDER BY m.NMVCONCEPT
    """
    cursor.execute(items_query, {
        "employee_id": employee_id,
        "clase_id": clase_id,
        "period_start": header['period_start'],
        "period_end": header['period_end']
    })
    rows = cursor.fetchall()
    
    items = []
    total_dev = 0
    total_ded = 0
    
    for row in rows:
        c_name, detail, qty, val_u, val_t, c_type = row
        
        # Skip items with zero value
        if val_t == 0:
            continue
            
        # NCPTIPO '+' = Devengado (income), '-' = Deducible (deduction)
        item_type = "Devengado" if c_type == '+' else "Deducible"
        
        items.append(PaymentItem(
            concept=c_name,
            description=detail,
            quantity=qty,
            unit_value=val_u,
            total_value=val_t,
            type=item_type
        ))
        
        if item_type == "Devengado":
            total_dev += val_t
        else:
            total_ded += val_t
            
    return PaymentStub(
        id=period_id,
        period_name=header['period_name'],
        period_start=header['period_start'],
        period_end=header['period_end'],
        employee_name=header['employee_name'],
        employee_id=employee_id,
        account_number=header['account_number'],
        salary=header['salary'],
        days_worked=int(header['days_worked'] or 0),
        items=items,
        total_devengado=total_dev,
        total_deducible=total_ded,
        net_pay=total_dev - total_ded
    )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
