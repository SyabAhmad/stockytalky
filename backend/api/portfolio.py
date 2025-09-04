from flask import Blueprint, request, session, jsonify, abort
from db.get_connection import get_db_connection

portfolio_api = Blueprint('portfolio', __name__)

def get_current_user_id():
    # Prefer session-based user id
    user_id = session.get('user_id')
    if user_id:
        try:
            return int(user_id)
        except Exception:
            pass

    # Fallback: X-User-Id header for local/dev testing (NOT for production)
    user_id = request.headers.get('X-User-Id')
    if user_id:
        try:
            return int(user_id)
        except Exception:
            pass

    abort(401, description='User not authenticated')

@portfolio_api.route('/api/portfolio', methods=['GET'])
def get_portfolio():
    user_id = get_current_user_id()
    conn = get_db_connection()
    cursor = conn.cursor()

    # Inspect crypto_prices columns so we don't reference non-existent columns
    cursor.execute("""
      SELECT column_name
      FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'crypto_prices'
    """)
    existing_cols = {row[0] for row in cursor.fetchall()}

    def pick(candidates, default=None):
        for c in candidates:
            if c in existing_cols:
                return c
        return default

    price_col = pick(['price_usd', 'price', 'close', 'last_price'])
    name_col = pick(['name', 'coin_name', 'token_name', 'title'])
    percent_col = pick(['percent_change_24h', 'change_24h', 'pct_change_24h', 'percent_change'])
    market_col = pick(['market_cap_usd', 'market_cap', 'mcap'])

    select_parts = [
        "up.symbol",
        "up.amount",
        (f"cp.{price_col} AS price_usd") if price_col else "NULL AS price_usd",
        (f"cp.{name_col} AS name") if name_col else "NULL AS name",
        (f"cp.{percent_col} AS percent_change_24h") if percent_col else "0 AS percent_change_24h",
        (f"cp.{market_col} AS market_cap_usd") if market_col else "NULL AS market_cap_usd",
    ]

    sql = f"""
      SELECT {', '.join(select_parts)}
      FROM user_portfolio AS up
      LEFT JOIN crypto_prices AS cp
        ON cp.symbol = up.symbol
      WHERE up.user_id = %s
      ORDER BY up.symbol
    """
    cursor.execute(sql, (user_id,))
    rows = cursor.fetchall()

    portfolio = []
    for r in rows:
        portfolio.append({
            'symbol': r[0],
            'amount': float(r[1]) if r[1] is not None else 0,
            'price_usd': float(r[2]) if r[2] is not None else None,
            'name': r[3] or '',
            'percent_change_24h': float(r[4]) if r[4] is not None else 0,
            'market_cap_usd': float(r[5]) if r[5] is not None else None,
        })

    cursor.close()
    return jsonify(portfolio)


@portfolio_api.route('/api/portfolio', methods=['POST'])
def add_to_portfolio():
    user_id = get_current_user_id()
    data = request.get_json(silent=True) or {}
    symbol = (data.get('symbol') or '').upper().strip()
    try:
        amount = float(data.get('amount', 0))
    except Exception:
        amount = 0

    if not symbol or amount <= 0:
        abort(400, description='Invalid payload')

    conn = get_db_connection()
    cursor = conn.cursor()

    # Ensure there's a unique constraint on (user_id, symbol) in your DB for this to work.
    cursor.execute("""
      INSERT INTO user_portfolio (user_id, symbol, amount)
      VALUES (%s, %s, %s)
      ON CONFLICT (user_id, symbol) DO UPDATE SET amount = EXCLUDED.amount
    """, (user_id, symbol, amount))
    conn.commit()
    cursor.close()
    return jsonify({'ok': True})

# NEW: delete a symbol for the current user
@portfolio_api.route('/api/portfolio', methods=['DELETE'])
def delete_from_portfolio():
    user_id = get_current_user_id()
    # prefer query param symbol for DELETE requests
    symbol = (request.args.get('symbol') or '').upper().strip()
    if not symbol:
        # allow JSON body fallback
        data = request.get_json(silent=True) or {}
        symbol = (data.get('symbol') or '').upper().strip()

    if not symbol:
        abort(400, description='Missing symbol')

    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
      DELETE FROM user_portfolio
      WHERE user_id = %s AND symbol = %s
    """, (user_id, symbol))
    conn.commit()
    cursor.close()
    return jsonify({'ok': True})
