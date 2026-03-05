import oracledb
import os
from dotenv import load_dotenv

load_dotenv(".env")

def test_api_query():
    conn = oracledb.connect(
        user=os.getenv("ORACLE_USER"),
        password=os.getenv("ORACLE_PASSWORD"),
        host=os.getenv("ORACLE_HOST"),
        port=int(os.getenv("ORACLE_PORT")),
        service_name=os.getenv("ORACLE_SERVICE")
    )
    
    employee_id = "1113783425"
    year = 2026
    
    cursor = conn.cursor()
    
    # This is exactly the query from main.py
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
            AND (TRIM(m.NMVCODIGO) = TRIM(n.NNMCODIGO) OR TRIM(m.NMVCODIGO) IS NULL OR TRIM(m.NMVCODIGO) = '')
        WHERE TRIM(n.NNMCLASENM) = 'NM01'
          AND EXTRACT(YEAR FROM n.NNMFECINI) = :year
          AND (TRIM(n.NNMVINCULA) = :employee_id OR TRIM(n.NNMVINCULA) = '.' OR n.NNMVINCULA IS NULL)
    ) 
    WHERE rn = 1
    ORDER BY nnmfecini ASC
    """
    
    cursor.execute(query, {"employee_id": employee_id, "year": year})
    print(f"Results for {employee_id} in {year}:")
    for row in cursor.fetchall():
        print(row)
    
    conn.close()

if __name__ == "__main__":
    test_api_query()
