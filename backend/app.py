from flask import Flask, jsonify, request
from flask_cors import CORS
import psycopg2
import pandas as pd
from datetime import datetime, timedelta
import os
from dotenv import load_dotenv
from db.get_connection import get_db_connection
from callAI import call_groq_mcp
import sys
import subprocess
import time
from fetch_and_store_crypto import CryptoDataFetcher
from api.auth import auth_api
from api.crypto_table import crypto_table_api
from api.crypto_history_points import crypto_history_points_api
from api.portfolio import portfolio_api
from api.crypto import crypto_api

from flask import Blueprint
from flask_cors import CORS as BlueprintCORS
import threading
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from collect_data import start_sync, stop_sync, sync_thread, stop_event

# --- In-memory sync logs ---
import threading
sync_logs = []
sync_logs_lock = threading.Lock()

# Patch print to capture sync logs
import builtins
real_print = print
def log_print(*args, **kwargs):
    msg = ' '.join(str(a) for a in args)
    with sync_logs_lock:
        sync_logs.append(msg)
        # Keep only last 100 lines
        if len(sync_logs) > 100:
            sync_logs.pop(0)
    real_print(*args, **kwargs)
print = log_print
# Load environment variables
load_dotenv()

app = Flask(__name__)
# Enable CORS for the frontend origin and allow credentials (cookies)
# IMPORTANT: when supports_credentials=True, don't use '*' for origins
CORS(app, origins=["http://localhost:3000"], supports_credentials=True)

app.register_blueprint(auth_api)
app.register_blueprint(crypto_table_api)
app.register_blueprint(crypto_history_points_api)
app.register_blueprint(portfolio_api)
app.register_blueprint(crypto_api)
# --- SYNC API Blueprint ---
sync_api = Blueprint('sync_api', __name__)
BlueprintCORS(sync_api)  # Enable CORS for this blueprint

@sync_api.route('/api/sync/start', methods=['POST', 'OPTIONS'])
def sync_start():
    if request.method == 'OPTIONS':
        return '', 200
    if not request.is_json:
        return jsonify({'error': 'Request must be application/json'}), 415
    data = request.get_json(silent=True)
    if not data:
        return jsonify({'error': 'Invalid or empty JSON body'}), 400
    password = data.get('password')
    if password != "12345":
        return jsonify({'error': 'Incorrect admin password'}), 401
    # Accept symbols from frontend, fallback to default if not provided
    symbols = data.get('symbols')
    if not symbols or not isinstance(symbols, list) or not all(isinstance(s, str) for s in symbols):
        # Fallback: get all available symbols from DB
        try:
            conn = get_db_connection()
            cursor = conn.cursor()
            cursor.execute("SELECT DISTINCT symbol FROM crypto_prices ORDER BY symbol")
            rows = cursor.fetchall()
            symbols = [row[0] for row in rows]
            conn.close()
            if not symbols:
                # Fallback to hardcoded if DB empty
                symbols = ['BTC', 'ETH', 'BNB', 'XRP', 'ADA']
        except Exception as e:
            print(f"Error fetching symbols from DB: {e}")
            symbols = ['BTC', 'ETH', 'BNB', 'XRP', 'ADA']
    start_sync(symbols, interval=10, max_rows=100)
    return jsonify({'ok': True, 'symbols': symbols})

@sync_api.route('/api/sync/stop', methods=['POST'])
def sync_stop():
    stop_sync()
    # Wait for thread to finish
    global sync_thread
    if sync_thread is not None:
        sync_thread.join(timeout=5)
    running = sync_thread is not None and sync_thread.is_alive()
    return jsonify({'ok': True, 'stopped': not running})
@sync_api.route('/api/sync/logs', methods=['GET'])
def sync_logs_endpoint():
    # Return last 100 log lines
    with sync_logs_lock:
        logs = list(sync_logs)
    return jsonify({'logs': logs})

@sync_api.route('/api/sync/status', methods=['GET'])
def sync_status():
    running = sync_thread is not None and sync_thread.is_alive()
    return jsonify({'running': running})

app.register_blueprint(sync_api)

# Database connection helper
def get_db():
    try:
        return get_db_connection()
    except Exception as e:
        print(f"Database connection error: {e}")
        return None

# Error handlers
@app.errorhandler(500)
def internal_server_error(e):
    return jsonify({'error': 'Internal server error'}), 500

@app.errorhandler(404)
def not_found(e):
    return jsonify({'error': 'Endpoint not found'}), 404

# Health check endpoint
@app.route('/health', methods=['GET'])
def health_check():
    return jsonify({'status': 'healthy', 'timestamp': datetime.now().isoformat()})

# Get latest cryptocurrency data
@app.route('/api/crypto/latest', methods=['GET'])
def get_latest_crypto():
    try:
        limit = request.args.get('limit', 10, type=int)
        
        conn = get_db()
        if not conn:
            return jsonify({'error': 'Database connection failed'}), 500
            
        # Query matches your database schema
        query = """
        SELECT DISTINCT ON (symbol) 
            symbol, 
            price_usd, 
            volume_24h_usd, 
            percent_change_24h, 
            market_cap_usd, 
            timestamp
        FROM crypto_prices 
        ORDER BY symbol, timestamp DESC 
        LIMIT %s
        """
        
        cursor = conn.cursor()
        cursor.execute(query, (limit,))
        rows = cursor.fetchall()
        
        # Convert to list of dictionaries
        cryptos = []
        for row in rows:
            crypto = {
                'symbol': row[0],
                'price_usd': float(row[1]) if row[1] else 0.0,
                'volume_24h_usd': float(row[2]) if row[2] else 0.0,
                'percent_change_24h': float(row[3]) if row[3] else 0.0,
                'market_cap_usd': float(row[4]) if row[4] else 0.0,
                'timestamp': row[5].isoformat() if row[5] else None
            }
            cryptos.append(crypto)
        
        conn.close()
        
        # Add name field based on symbol
        crypto_names = {
            'BTC': 'Bitcoin',
            'ETH': 'Ethereum',
            'BNB': 'BNB',
            'XRP': 'XRP',
            'ADA': 'Cardano',
            'SOL': 'Solana',
            'DOT': 'Polkadot',
            'DOGE': 'Dogecoin',
            'MATIC': 'Polygon',
            'AVAX': 'Avalanche'
        }
        
        for crypto in cryptos:
            crypto['name'] = crypto_names.get(crypto['symbol'], crypto['symbol'])
        
        return jsonify(cryptos)
        
    except Exception as e:
        print(f"Error in get_latest_crypto: {e}")
        return jsonify({'error': str(e)}), 500

# Get market overview
@app.route('/api/crypto/market-overview', methods=['GET'])
def get_market_overview():
    try:
        conn = get_db()
        if not conn:
            return jsonify({'error': 'Database connection failed'}), 500
            
        query = """
        SELECT DISTINCT ON (symbol) 
            symbol, 
            price_usd, 
            percent_change_24h, 
            market_cap_usd, 
            timestamp
        FROM crypto_prices 
        ORDER BY symbol, timestamp DESC 
        LIMIT 8
        """
        
        cursor = conn.cursor()
        cursor.execute(query)
        rows = cursor.fetchall()
        
        # Convert to list of dictionaries
        market_data = []
        for row in rows:
            crypto = {
                'symbol': row[0],
                'price_usd': float(row[1]) if row[1] else 0.0,
                'percent_change_24h': float(row[2]) if row[2] else 0.0,
                'market_cap_usd': float(row[3]) if row[3] else 0.0,
                'timestamp': row[4].isoformat() if row[4] else None
            }
            market_data.append(crypto)
        
        conn.close()
        
        # Add name field
        crypto_names = {
            'BTC': 'Bitcoin',
            'ETH': 'Ethereum',
            'BNB': 'BNB',
            'XRP': 'XRP',
            'ADA': 'Cardano',
            'SOL': 'Solana',
            'DOT': 'Polkadot',
            'DOGE': 'Dogecoin'
        }
        
        for crypto in market_data:
            crypto['name'] = crypto_names.get(crypto['symbol'], crypto['symbol'])
        
        return jsonify(market_data)
        
    except Exception as e:
        print(f"Error in get_market_overview: {e}")
        return jsonify({'error': str(e)}), 500

# Get trending cryptocurrencies
@app.route('/api/crypto/trending', methods=['GET'])
def get_trending_cryptos():
    try:
        conn = get_db()
        if not conn:
            return jsonify({'error': 'Database connection failed'}), 500
            
        query = """
        SELECT DISTINCT ON (symbol) 
            symbol, 
            percent_change_24h, 
            price_usd,
            volume_24h_usd
        FROM crypto_prices 
        ORDER BY symbol, timestamp DESC
        """
        
        cursor = conn.cursor()
        cursor.execute(query)
        rows = cursor.fetchall()
        
        # Convert to list and sort by absolute change
        trending = []
        for row in rows:
            crypto = {
                'symbol': row[0],
                'percent_change_24h': float(row[1]) if row[1] else 0.0,
                'price_usd': float(row[2]) if row[2] else 0.0,
                'volume_24h_usd': float(row[3]) if row[3] else 0.0
            }
            trending.append(crypto)
        
        # Sort by absolute change for trending
        trending.sort(key=lambda x: abs(x['percent_change_24h']), reverse=True)
        
        conn.close()
        
        return jsonify(trending[:10])  # Return top 10
        
    except Exception as e:
        print(f"Error in get_trending_cryptos: {e}")
        return jsonify({'error': str(e)}), 500

# Get crypto analysis
@app.route('/api/crypto/analysis/<symbol>', methods=['GET'])
def get_crypto_analysis(symbol):
    try:
        conn = get_db()
        if not conn:
            return jsonify({'error': 'Database connection failed'}), 500
            
        # Get recent data for the symbol
        query = """
        SELECT * FROM crypto_prices 
        WHERE symbol = %s 
        ORDER BY timestamp DESC 
        LIMIT 30
        """
        
        cursor = conn.cursor()
        cursor.execute(query, (symbol.upper(),))
        rows = cursor.fetchall()
        
        if not rows:
            conn.close()
            return jsonify({'error': f'No data found for {symbol}'}), 404
        
        # Convert to list for analysis
        latest = rows[0]
        
        # Calculate basic metrics
        current_price = float(latest[2]) if latest[2] else 0.0  # price_usd column
        percent_change_24h = float(latest[4]) if latest[4] else 0.0  # percent_change_24h column
        
        # Simple recommendation logic
        if percent_change_24h > 5:
            recommendation = "Consider taking profits - price has increased significantly"
        elif percent_change_24h < -5:
            recommendation = "Potential buying opportunity - price has dropped significantly"
        elif percent_change_24h > 2:
            recommendation = "Positive momentum - consider holding or adding to position"
        elif percent_change_24h < -2:
            recommendation = "Price weakness - monitor closely for entry points"
        else:
            recommendation = "Price is relatively stable - maintain current position"
        
        analysis = {
            'symbol': symbol.upper(),
            'current_price': current_price,
            'percent_change_24h': percent_change_24h,
            'recommendation': recommendation,
            'last_updated': latest[6].isoformat() if latest[6] else datetime.now().isoformat()  # timestamp column
        }
        
        conn.close()
        return jsonify(analysis)
        
    except Exception as e:
        print(f"Error in get_crypto_analysis: {e}")
        return jsonify({'error': str(e)}), 500

# Chat endpoint for AI responses
@app.route('/api/chat', methods=['POST'])
def chat():
    try:
        data = request.get_json()
        user_message = data.get('message', '')
        
        if not user_message:
            return jsonify({'error': 'Message is required'}), 400
        
        # Get crypto data for context
        conn = get_db()
        crypto_context = "Current crypto market data:\n"
        
        if conn:
            query = """
            SELECT DISTINCT ON (symbol) 
                symbol, price_usd, percent_change_24h, volume_24h_usd, market_cap_usd
            FROM crypto_prices 
            ORDER BY symbol, timestamp DESC 
            LIMIT 10
            """
            cursor = conn.cursor()
            cursor.execute(query)
            rows = cursor.fetchall()
            
            for row in rows:
                symbol = row[0]
                price = float(row[1]) if row[1] else 0.0
                change = float(row[2]) if row[2] else 0.0
                crypto_context += f"{symbol}: ${price:.2f} ({change:+.2f}%)\n"
            
            conn.close()
        else:
            crypto_context = "Unable to fetch current market data."
        
        # Prepare messages for AI
        messages = [
            {
                "role": "system",
                "content": f"""You are StockyBot, a cryptocurrency trading assistant. 
                You help users with crypto trading advice, market analysis, and investment decisions.
                
                {crypto_context}
                
                Provide helpful, accurate responses about cryptocurrency trading and market analysis.
                Keep responses concise and actionable."""
            },
            {
                "role": "user",
                "content": user_message
            }
        ]
        
        # Get AI response
        try:
            ai_response = call_groq_mcp(messages)
            if ai_response:
                return jsonify({'response': ai_response})
            else:
                return jsonify({'response': "I'm having trouble processing your request right now. Please try again."})
        except Exception as ai_error:
            print(f"AI error: {ai_error}")
            return jsonify({'response': "I'm experiencing some technical difficulties with my AI processing. Please try again later."})
            
    except Exception as e:
        print(f"Error in chat endpoint: {e}")
        return jsonify({'error': str(e)}), 500

# Get historical data for a specific crypto
@app.route('/api/crypto/history/<symbol>', methods=['GET'])
def get_crypto_history(symbol):
    try:
        days = request.args.get('days', 30, type=int)
        conn = get_db()
        if not conn:
            return jsonify({'error': 'Database connection failed'}), 500
        query = """
        SELECT * FROM crypto_prices 
        WHERE symbol = %s 
        AND timestamp >= NOW() - INTERVAL '%s days'
        ORDER BY timestamp DESC
        """
        cursor = conn.cursor()
        cursor.execute(query, (symbol.upper(), days))
        rows = cursor.fetchall()
        conn.close()
        # Always return 200 with empty list if no data
        if not rows:
            return jsonify([])  # <-- changed from 404 to 200
        result = []
        for row in rows:
            result.append({
                'symbol': row[1],
                'price_usd': float(row[2]) if row[2] else 0.0,
                'volume_24h_usd': float(row[3]) if row[3] else 0.0,
                'percent_change_24h': float(row[4]) if row[4] else 0.0,
                'market_cap_usd': float(row[5]) if row[5] else 0.0,
                'timestamp': row[6].isoformat() if row[6] else None
            })
        return jsonify(result)
    except Exception as e:
        print(f"Error in get_crypto_history: {e}")
        return jsonify({'error': str(e)}), 500

# Serve distinct crypto symbols for frontend search
@app.route('/api/crypto/symbols', methods=['GET'])
def get_crypto_symbols():
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT DISTINCT symbol FROM crypto_prices ORDER BY symbol")
        rows = cursor.fetchall()
        cursor.close()
        conn.close()
        return jsonify([r[0] for r in rows])
    except Exception as e:
        print(f"Error in /api/crypto/symbols: {e}")
        # Return empty list on error; frontend has a fallback
        return jsonify([]), 200

def check_database_connection():
    """Check if database is accessible"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT 1")
        conn.close()
        print("✓ Database connection successful")
        return True
    except Exception as e:
        print(f"✗ Database connection failed: {e}")
        return False


def check_table_exists(table_name):
    """Check if a table exists in the public schema"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("""
            SELECT EXISTS (
                SELECT FROM information_schema.tables 
                WHERE table_schema = 'public' 
                AND table_name = %s
            );
        """, (table_name,))
        exists = cursor.fetchone()[0]
        conn.close()
        if exists:
            print(f"✓ {table_name} table exists")
            return True
        else:
            print(f"✗ {table_name} table does not exist")
            return False
    except Exception as e:
        print(f"✗ Error checking table {table_name}: {e}")
        return False


def create_crypto_prices_table():
    """Create crypto_prices table if it doesn't exist"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS crypto_prices (
                id SERIAL PRIMARY KEY,
                symbol VARCHAR(10) NOT NULL,
                price_usd DECIMAL(20, 8),
                volume_24h_usd DECIMAL(20, 2),
                percent_change_24h DECIMAL(10, 4),
                market_cap_usd DECIMAL(20, 2),
                timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        """)
        conn.commit()
        conn.close()
        print("✓ crypto_prices table created")
        return True
    except Exception as e:
        print(f"✗ Error creating crypto_prices table: {e}")
        return False

def create_user_portfolio_table():
    """Create user_portfolio table if it doesn't exist, with unique constraint on (user_id, symbol)"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS user_portfolio (
                id SERIAL PRIMARY KEY,
                user_id INTEGER NOT NULL,
                symbol VARCHAR(10) NOT NULL,
                amount DECIMAL(20, 8) NOT NULL,
                UNIQUE (user_id, symbol)
            );
        """)
        conn.commit()
        conn.close()
        print("✓ user_portfolio table created (with unique user_id, symbol)")
        return True
    except Exception as e:
        print(f"✗ Error creating user_portfolio table: {e}")
        return False


def ensure_user_portfolio_unique_constraint():
    """Ensure user_portfolio has a UNIQUE(user_id, symbol) constraint and fix duplicates if needed."""
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        # Check whether any UNIQUE/PK constraint exists over (user_id, symbol)
        cursor.execute(
            """
            SELECT tc.constraint_name
            FROM information_schema.table_constraints tc
            JOIN information_schema.constraint_column_usage ccu1
              ON ccu1.constraint_name = tc.constraint_name
             AND ccu1.table_schema = tc.table_schema
             AND ccu1.table_name = tc.table_name
             AND ccu1.column_name = 'user_id'
            JOIN information_schema.constraint_column_usage ccu2
              ON ccu2.constraint_name = tc.constraint_name
             AND ccu2.table_schema = tc.table_schema
             AND ccu2.table_name = tc.table_name
             AND ccu2.column_name = 'symbol'
            WHERE tc.table_schema = 'public'
              AND tc.table_name = 'user_portfolio'
              AND tc.constraint_type IN ('UNIQUE','PRIMARY KEY')
            LIMIT 1
            """
        )
        exists = cursor.fetchone() is not None
        if exists:
            conn.close()
            print("✓ user_portfolio has UNIQUE/PK on (user_id, symbol)")
            return True

        # Try to add the constraint directly
        try:
            cursor.execute(
                "ALTER TABLE user_portfolio ADD CONSTRAINT user_portfolio_user_id_symbol_key UNIQUE (user_id, symbol);"
            )
            conn.commit()
            conn.close()
            print("✓ Added UNIQUE(user_id, symbol) constraint to user_portfolio")
            return True
        except Exception as e:
            # Likely due to duplicate rows; attempt to fix duplicates then retry
            print(f"⚠ Could not add UNIQUE constraint initially: {e}")
            print("Attempting to merge duplicate rows in user_portfolio...")
            conn.rollback()
            # Find duplicates
            cursor.execute(
                """
                SELECT user_id, symbol
                FROM user_portfolio
                GROUP BY user_id, symbol
                HAVING COUNT(*) > 1
                """
            )
            dups = cursor.fetchall()
            for user_id, symbol in dups:
                # Sum amounts for duplicates
                cursor.execute(
                    "SELECT id, amount FROM user_portfolio WHERE user_id = %s AND symbol = %s ORDER BY id ASC",
                    (user_id, symbol),
                )
                rows = cursor.fetchall()
                total_amount = sum(float(r[1]) for r in rows)
                # Keep the first row, delete the rest
                keep_id = rows[0][0]
                delete_ids = tuple(r[0] for r in rows[1:])
                cursor.execute(
                    "UPDATE user_portfolio SET amount = %s WHERE id = %s",
                    (total_amount, keep_id),
                )
                if delete_ids:
                    cursor.execute(
                        f"DELETE FROM user_portfolio WHERE id IN ({','.join(['%s']*len(delete_ids))})",
                        delete_ids,
                    )
            conn.commit()
            # Retry adding constraint
            cursor.execute(
                "ALTER TABLE user_portfolio ADD CONSTRAINT user_portfolio_user_id_symbol_key UNIQUE (user_id, symbol);"
            )
            conn.commit()
            conn.close()
            print("✓ Duplicate rows merged and UNIQUE constraint added to user_portfolio")
            return True
    except Exception as e:
        print(f"✗ Failed to ensure unique constraint on user_portfolio: {e}")
        try:
            conn.close()
        except Exception:
            pass
        return False

def populate_sample_data():
    """Add some sample data to the database"""
    try:
        load_dotenv()
        api_key = os.getenv("COINMARKETCAP_API_KEY")
        
        if not api_key:
            print("⚠ COINMARKETCAP_API_KEY not found, skipping data population")
            return False
        
        fetcher = CryptoDataFetcher(api_key)
        symbols = ['BTC', 'ETH', 'BNB', 'XRP', 'ADA']
        
        print("Populating sample cryptocurrency data...")
        
        for symbol in symbols:
            try:
                print(f"Fetching {symbol}...")
                conn = get_db_connection()
                api_data = fetcher.fetch_data_for_symbol(symbol)
                success = fetcher.store_data(conn, api_data, symbol)
                conn.close()
                
                if success:
                    print(f"✓ {symbol} data stored")
                else:
                    print(f"✗ Failed to store {symbol} data")
                    
                time.sleep(1)  # Rate limiting
                
            except Exception as e:
                print(f"✗ Error processing {symbol}: {e}")
        
        return True
        
    except Exception as e:
        print(f"✗ Error populating data: {e}")
        return False




def main(host, port):
    print("🚀 Starting StockyTalky Backend Setup...")
    # Check database connection
    if not check_database_connection():
        print("Please ensure PostgreSQL is running and check your .env file")
        return
    # Check if crypto_prices table exists, create if not
    if not check_table_exists('crypto_prices'):
        if not create_crypto_prices_table():
            print("Failed to create crypto_prices table. Exiting.")
            return
    # Check if user_portfolio table exists, create if not
    if not check_table_exists('user_portfolio'):
        if not create_user_portfolio_table():
            print("Failed to create user_portfolio table. Exiting.")
            return
    # Ensure unique constraint exists (and fix duplicates) for upserts
    ensure_user_portfolio_unique_constraint()
    # Check if we have data
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT COUNT(*) FROM crypto_prices")
        count = cursor.fetchone()[0]
        conn.close()
        if count == 0:
            print("No data found. Populating with sample data...")
            populate_sample_data()
        else:
            print(f"✓ Found {count} records in database")
    except Exception as e:
        print(f"Error checking data: {e}")
    # Start the Flask server
    print("\n🌐 Starting Flask API server...")
    print(f"Server will be available at: http://{host}:{port}")
    subprocess.run([sys.executable, "app.py"])

if __name__ == "__main__":
    # Ensure tables exist before running
    if not check_table_exists('crypto_prices'):
        create_crypto_prices_table()
    if not check_table_exists('user_portfolio'):
        create_user_portfolio_table()
    # Ensure unique constraint exists (and fix duplicates) for upserts
    ensure_user_portfolio_unique_constraint()
    app.run(host="0.0.0.0", port=8000)




