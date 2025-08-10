from flask import Blueprint, jsonify
from db.get_connection import get_db_connection

crypto_table_api = Blueprint('crypto_table_api', __name__)

@crypto_table_api.route('/api/crypto/table', methods=['GET'])
def get_crypto_table():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('''
        SELECT id, symbol, price_usd, market_cap_usd, volume_24h_usd, percent_change_24h, timestamp
        FROM crypto_prices
        ORDER BY timestamp DESC
        LIMIT 30
    ''')
    rows = cursor.fetchall()
    cursor.close()
    conn.close()
    data = [
        {
            'id': row[0],
            'symbol': row[1],
            'price_usd': float(row[2]) if row[2] is not None else None,
            'market_cap_usd': float(row[3]) if row[3] is not None else None,
            'volume_24h_usd': float(row[4]) if row[4] is not None else None,
            'percent_change_24h': float(row[5]) if row[5] is not None else None,
            'timestamp': row[6].strftime('%Y-%m-%d %H:%M:%S') if row[6] else None
        }
        for row in rows
    ]
    return jsonify(data)
