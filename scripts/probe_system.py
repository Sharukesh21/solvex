import os
import sys
import sqlite3
import requests
import json
import dotenv

dotenv.load_dotenv()

print('=== 1. DATABASE INVENTORY ===')
conn = sqlite3.connect('antigravity.db')
c = conn.cursor()
tables = [t[0] for t in c.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()]
print('Total DB Tables:', len(tables))
print('Tables list:', tables)

users = c.execute('SELECT email, role, is_active FROM users').fetchall()
print('Users in DB:', users)

print('\n=== 2. PROBE ENDPOINTS ===')
base = 'http://127.0.0.1:8000'
try:
    r_h = requests.get(f'{base}/health', timeout=3)
    print('/health ->', r_h.status_code, r_h.json())
    r_r = requests.get(f'{base}/readiness', timeout=3)
    print('/readiness ->', r_r.status_code, r_r.json())
except Exception as e:
    print('Health check error:', e)
