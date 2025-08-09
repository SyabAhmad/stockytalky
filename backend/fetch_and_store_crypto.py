import os
import requests
import psycopg2
from dotenv import load_dotenv
from datetime import datetime
from db.get_connection import get_db_connection
import pandas as pd
import numpy as np
import plotly.express as px
import plotly.graph_objects as go
import seaborn as sns
import matplotlib.pyplot as plt
from db.get_connection import get_db_connection
from pydantic_ai import Agent

load_dotenv()
API_KEY = os.getenv("COINMARKETCAP_API_KEY")

# ——— Your existing fetcher ———
class CryptoDataFetcher:
    def __init__(self, api_key, api_url="https://pro-api.coinmarketcap.com/v1/cryptocurrency/quotes/latest"):
        self.api_key = api_key
        self.api_url = api_url
        if not self.api_key:
            raise ValueError("API key not found. Please set COINMARKETCAP_API_KEY in your .env file.")

    def fetch_data_for_symbol(self, symbol):
        params = {'symbol': symbol, 'convert': 'USD'}
        headers = {'X-CMC_PRO_API_KEY': self.api_key}
        resp = requests.get(self.api_url, headers=headers, params=params)
        resp.raise_for_status()
        return resp.json()

    def _prepare_insert_data(self, symbol, data):
        quote = data['data'][symbol]['quote']['USD']
        ts = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        return (
            symbol,
            quote['price'],
            quote['volume_24h'],
            quote.get('percent_change_24h'),
            quote['market_cap'],
            ts,
        )

    def store_data(self, conn, api_data, symbol):
        insert = self._prepare_insert_data(symbol, api_data)
        cur = conn.cursor()
        cur.execute(
            """
            INSERT INTO crypto_prices
              (symbol, price_usd, volume_24h_usd, percent_change_24h, market_cap_usd, timestamp)
            VALUES (%s,%s,%s,%s,%s,%s)
            """, insert
        )
        conn.commit()
        return True

# ——— PydanticAI Agent ———
agent = Agent(
    name="CryptoDataAgent",
    system_prompt=(
        "You have two tools:\n"
        "  • fetch(symbol) → returns raw CoinMarketCap JSON\n"
        "  • store(api_data, symbol) → writes into postgres\n"
    )
)

@agent.tool_plain(name="fetch") 
def fetch(symbol: str) -> dict:
    """Fetch the raw JSON payload for a given symbol."""
    fetcher = CryptoDataFetcher(API_KEY)
    data = fetcher.fetch_data_for_symbol(symbol)
    if 'data' not in data or symbol not in data['data']:
        raise ValueError(f"Bad response for {symbol}")
    return data

@agent.tool_plain(name="store")
def store(api_data: dict, symbol: str) -> str:
    """Store the given payload into Postgres and return status."""
    conn = get_db_connection()
    ok = CryptoDataFetcher(API_KEY).store_data(conn, api_data, symbol)
    conn.close()
    return "stored" if ok else "failed"

# --- Visualization and Recommendation API for frontend ---

def get_crypto_visualizations(selected_symbols=None):
    """
    Returns all visualization data as dicts for the frontend.
    Args:
        selected_symbols (list[str]): List of symbols to include. If None, use top 3.
    Returns:
        dict: {
            "price_history": {...},
            "volume_history": {...},
            "price_change": {...},
            "market_cap": {...},
            "correlation": {...},
            "recommendations": [...]
        }
    """
    conn = get_db_connection()
    query = """
    SELECT symbol, price_usd, volume_24h_usd, percent_change_24h, 
           market_cap_usd, timestamp 
    FROM crypto_prices 
    ORDER BY timestamp DESC
    """
    df = pd.read_sql(query, conn, parse_dates=['timestamp'])
    conn.close()
    if df.empty:
        return {"error": "No data available. Please collect some data first."}

    symbols = df['symbol'].unique().tolist()
    if not selected_symbols:
        selected_symbols = symbols[:3]
    filtered_df = df[df['symbol'].isin(selected_symbols)]

    # Price History
    price_history = {
        "timestamp": filtered_df['timestamp'].astype(str).tolist(),
        "symbol": filtered_df['symbol'].tolist(),
        "price_usd": filtered_df['price_usd'].tolist()
    }

    # Volume History
    volume_history = {
        "timestamp": filtered_df['timestamp'].astype(str).tolist(),
        "symbol": filtered_df['symbol'].tolist(),
        "volume_24h_usd": filtered_df['volume_24h_usd'].tolist()
    }

    # 24h Price Change
    latest_data = df.sort_values('timestamp').drop_duplicates(subset=['symbol'], keep='last')
    latest_filtered = latest_data[latest_data['symbol'].isin(selected_symbols)]
    price_change = {
        "symbol": latest_filtered['symbol'].tolist(),
        "percent_change_24h": latest_filtered['percent_change_24h'].tolist()
    }

    # Market Cap
    market_cap = {
        "symbol": latest_filtered['symbol'].tolist(),
        "market_cap_usd": latest_filtered['market_cap_usd'].tolist()
    }

    # Correlation Heatmap
    pivot_df = filtered_df.pivot_table(
        index='timestamp', 
        columns='symbol', 
        values='price_usd'
    )
    corr = pivot_df.corr()
    correlation = {
        "symbols": corr.columns.tolist(),
        "matrix": corr.values.tolist()
    }

    # Recommendations
    recommendations = []
    for symbol in selected_symbols:
        symbol_data = df[df['symbol'] == symbol].sort_values('timestamp')
        if len(symbol_data) < 2:
            continue
        latest_price = symbol_data['price_usd'].iloc[-1]
        price_change_val = symbol_data['percent_change_24h'].iloc[-1]
        if price_change_val > 5:
            recommendation = "Consider Taking Profit"
            reason = f"Price increased by {price_change_val:.2f}% in 24h"
        elif price_change_val < -5:
            recommendation = "Consider Buying"
            reason = f"Price dropped by {abs(price_change_val):.2f}% in 24h"
        else:
            recommendation = "Hold"
            reason = "Price relatively stable"
        recommendations.append({
            "symbol": symbol,
            "price": float(latest_price),
            "change_24h": float(price_change_val),
            "recommendation": recommendation,
            "reason": reason
        })

    return {
        "price_history": price_history,
        "volume_history": volume_history,
        "price_change": price_change,
        "market_cap": market_cap,
        "correlation": correlation,
        "recommendations": recommendations
    }

# Expose for import
__all__ = ["agent", "fetch", "store", "CryptoDataFetcher"]
