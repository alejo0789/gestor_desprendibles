import oracledb
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv(".env")

def debug_payroll():
    conn = oracledb.connect(
        user=os.getenv("ORACLE_USER"),
        password=os.getenv("ORACLE_PASSWORD"),
        host=os.getenv("ORACLE_HOST"),
        port=int(os.getenv("ORACLE_PORT")),
        service_name=os.getenv("ORACLE_SERVICE")
    )
    
    employee_id = "1113783425" # Using the ID from development mock, or I should try to get it from the user's session if I could. 
                               # Wait, I don't know the USER'S actual ID. I should ask or try to infer.
                               # In the previous turn, the user's mock ID was 1113783425.
    
    cursor = conn.cursor()
    
    print(f"--- Debugging Payroll for Employee: {employee_id} ---")
    
    print("\n1. All NM01 periods in 2026 (NMNOMINA):")
    cursor.execute("""
        SELECT NNMCODIGO, NNMCLASENM, NNMNOMBRE, NNMFECINI, NNMFECFIN, NNMVINCULA
        FROM MANAGER.NMNOMINA
        WHERE NNMCLASENM = 'NM01'
          AND EXTRACT(YEAR FROM NNMFECINI) = 2026
        ORDER BY NNMFECINI ASC
    """)
    for row in cursor.fetchall():
        print(row)

    print("\n2. All movements for employee in 2026 (NMNOMIMOV):")
    cursor.execute("""
        SELECT DISTINCT NMVCODIGO, NMVCLASENM, NMVFECHA, NMVDIASLAB
        FROM MANAGER.NMNOMIMOV
        WHERE TRIM(NMVVINCULA) = :eid
          AND EXTRACT(YEAR FROM NMVFECHA) = 2026
        ORDER BY NMVFECHA ASC
    """, {"eid": employee_id})
    for row in cursor.fetchall():
        print(row)

    print("\n3. Testing the JOIN logic specifically for February:")
    cursor.execute("""
        SELECT n.NNMCODIGO, n.NNMFECINI, n.NNMFECFIN, m.NMVFECHA
        FROM MANAGER.NMNOMINA n
        JOIN MANAGER.NMNOMIMOV m 
            ON  TRIM(m.NMVCODIGO)   = TRIM(n.NNMCODIGO)
            AND TRIM(m.NMVCLASENM)  = TRIM(n.NNMCLASENM)
        WHERE TRIM(m.NMVVINCULA) = :eid
          AND n.NNMCLASENM = 'NM01'
          AND n.NNMFECINI >= TO_DATE('2026-02-01', 'YYYY-MM-DD')
          AND n.NNMFECINI <= TO_DATE('2026-02-28', 'YYYY-MM-DD')
    """, {"eid": employee_id})
    for row in cursor.fetchall():
        print(row)

    conn.close()

if __name__ == "__main__":
    debug_payroll()
