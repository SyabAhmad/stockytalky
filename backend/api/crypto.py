from flask import Blueprint, request, jsonify, abort
from db.get_connection import get_db_connection

crypto_api = Blueprint('crypto', __name__)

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

@crypto_api.route('/api/crypto/history', methods=['GET'])
def crypto_history():
    symbol = (request.args.get('symbol') or '').upper().strip()
    if not symbol:
        abort(400, description='Missing symbol')

    conn = get_db_connection()
    cur = conn.cursor()

    # Inspect columns so we pick sensible names regardless of schema variations
    cur.execute("""
      SELECT column_name
      FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'crypto_prices'
    """)
    existing_cols = {r[0] for r in cur.fetchall()}

    date_col = next((c for c in ('date', 'time', 'timestamp', 'ts', 'created_at', 'updated_at') if c in existing_cols), None)
    price_col = next((c for c in ('price_usd', 'price', 'close', 'last_price') if c in existing_cols), None)
    vol_col = next((c for c in ('volume_24h', 'volume', 'volume_usd') if c in existing_cols), None)

    if not date_col or not price_col:
        cur.close()
        abort(500, description='crypto_prices missing required columns (date/price)')

    # Limit to a reasonable number to avoid huge payloads; remove/adjust LIMIT as needed
    sql = f"""
      SELECT {date_col} AS date, {price_col} AS price, {vol_col if vol_col else 'NULL'} AS volume
      FROM crypto_prices
      WHERE symbol = %s
      ORDER BY {date_col} ASC
      LIMIT 5000
    """
    cur.execute(sql, (symbol,))
    rows = cur.fetchall()

    out = []
    for r in rows:
        dt = r[0]
        out.append({
            'date': dt.isoformat() if hasattr(dt, 'isoformat') else str(dt),
            'price_usd': float(r[1]) if r[1] is not None else None,
            'volume_24h': float(r[2]) if r[2] is not None else None,
        })

    cur.close()
    return jsonify(out)