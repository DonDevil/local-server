import sqlite3
from pathlib import Path

def get_connection(db_path):

    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row

    return conn

def init_database(db_path):

    Path(db_path).parent.mkdir(
        parents=True,
        exist_ok=True
    )

    conn = get_connection(db_path)

    create_tables(conn)

    conn.commit()
    conn.close()

def create_tables(conn):
    conn.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            
            username TEXT UNIQUE NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            
            reset_otp TEXT,
            reset_expiry TEXT,
                 
            is_admin INTEGER DEFAULT 0,
            is_active INTEGER DEFAULT 1,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)