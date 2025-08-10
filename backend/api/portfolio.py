from flask import Blueprint, request, jsonify, session
from db.get_connection import get_db_connection

portfolio_api = Blueprint('portfolio_api', __name__)

# For demo: use a simple user_id from session or always 1
USER_ID = 1

@portfolio_api.route('/api/portfolio', methods=['GET'])
def get_portfolio():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('''
        SELECT symbol, amount FROM user_portfolio WHERE user_id = %s
    ''', (USER_ID,))
    rows = cursor.fetchall()
    assets = []
    for symbol, amount in rows:
        # Get latest price and info for this symbol
        cursor.execute('''
            SELECT price_usd, market_cap_usd, volume_24h_usd, percent_change_24h
            FROM crypto_prices
            WHERE symbol = %s
            ORDER BY timestamp DESC
            LIMIT 1
        ''', (symbol,))
        price_row = cursor.fetchone()
        if price_row:
            price_usd, market_cap_usd, volume_24h_usd, percent_change_24h = price_row
        else:
            price_usd = market_cap_usd = volume_24h_usd = percent_change_24h = 0
        assets.append({
            'symbol': symbol,
            'name': symbol,  # Optionally map to real name
            'amount': float(amount),
            'price_usd': float(price_usd),
            'market_cap_usd': float(market_cap_usd),
            'volume_24h_usd': float(volume_24h_usd),
            'percent_change_24h': float(percent_change_24h),
        })
    cursor.close()
    conn.close()
    return jsonify(assets)

@portfolio_api.route('/api/portfolio', methods=['POST'])
def add_to_portfolio():
    data = request.get_json()
    symbol = data.get('symbol')
    amount = data.get('amount')
    if not symbol or not amount:
        return jsonify({'error': 'Missing symbol or amount'}), 400
    conn = get_db_connection()
    cursor = conn.cursor()
    # Upsert: add or update amount
    cursor.execute('''
        INSERT INTO user_portfolio (user_id, symbol, amount)
        VALUES (%s, %s, %s)
        ON CONFLICT (user_id, symbol) DO UPDATE SET amount = EXCLUDED.amount
    ''', (USER_ID, symbol, amount))
    conn.commit()
    cursor.close()
    conn.close()
    return jsonify({'ok': True})
