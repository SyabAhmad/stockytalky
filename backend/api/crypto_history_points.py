from flask import Blueprint, jsonify, request
from db.get_connection import get_db_connection

crypto_history_points_api = Blueprint('crypto_history_points_api', __name__)

@crypto_history_points_api.route('/api/crypto/history_points/<symbol>')
def get_crypto_history_points(symbol):
    limit = int(request.args.get('limit', 100))
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('''
        SELECT timestamp, price_usd
        FROM crypto_prices
        WHERE LOWER(symbol) = LOWER(%s)
        ORDER BY timestamp DESC
        LIMIT %s
    ''', (symbol, limit))
    rows = cursor.fetchall()
    cursor.close()
    conn.close()
    # Return oldest to newest
    data = [
        {"date": row[0].strftime('%Y-%m-%d %H:%M:%S'), "price_usd": float(row[1])}
        for row in rows[::-1]
    ]
    return jsonify(data)
