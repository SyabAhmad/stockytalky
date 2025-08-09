from flask import Blueprint, jsonify, request
from db.get_connection import get_db_connection

crypto_api = Blueprint('crypto_api', __name__)

@crypto_api.route('/api/crypto/trending', methods=['GET'])
def get_trending_cryptos():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT symbol, percent_change_24h
        FROM crypto_prices
        ORDER BY timestamp DESC
        LIMIT 5
    """)
    rows = cursor.fetchall()
    cursor.close()
    conn.close()
    data = [{"symbol": row[0], "percent_change_24h": float(row[1])} for row in rows]
    return jsonify(data)

@crypto_api.route('/api/crypto/latest')
def get_latest_cryptos():
    limit = int(request.args.get('limit', 12))
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT symbol, price_usd, market_cap_usd, volume_24h_usd, percent_change_24h
        FROM crypto_prices
        WHERE timestamp = (
            SELECT MAX(timestamp) FROM crypto_prices AS cp2 WHERE cp2.symbol = crypto_prices.symbol
        )
        ORDER BY market_cap_usd DESC NULLS LAST
        LIMIT %s
    """, (limit,))
    rows = cursor.fetchall()
    cursor.close()
    conn.close()
    data = [
        {
            "symbol": row[0],
            "name": row[0],  # You can map symbol to name if you have a mapping
            "price_usd": float(row[1]) if row[1] is not None else None,
            "market_cap_usd": float(row[2]) if row[2] is not None else None,
            "volume_24h_usd": float(row[3]) if row[3] is not None else None,
            "percent_change_24h": float(row[4]) if row[4] is not None else None,
        }
        for row in rows
    ]
    return jsonify(data)

@crypto_api.route('/api/crypto/history/<symbol>')
def get_crypto_history(symbol):
    days = int(request.args.get('days', 30))
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT date_trunc('day', timestamp) AS day, AVG(price_usd)
        FROM crypto_prices
        WHERE LOWER(symbol) = LOWER(%s)
        GROUP BY day
        ORDER BY day DESC
        LIMIT %s
    """, (symbol, days))
    rows = cursor.fetchall()
    cursor.close()
    conn.close()
    data = [
        {"date": row[0].strftime('%Y-%m-%d'), "price_usd": float(row[1])}
        for row in rows[::-1]
    ]
    return jsonify(data)