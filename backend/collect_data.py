import time
import argparse
import os
import threading
from dotenv import load_dotenv
from db.get_connection import get_db_connection
from fetch_and_store_crypto import CryptoDataFetcher
from db.query_utils import execute_query, execute_and_commit

sync_thread = None
stop_event = threading.Event()

def start_sync(symbols, interval=10, max_rows=100):
    global sync_thread, stop_event
    stop_event.clear()
    def run():
        collect_crypto_data(symbols, interval, max_rows, stop_event)
    sync_thread = threading.Thread(target=run, daemon=True)
    sync_thread.start()

def stop_sync():
    global stop_event
    stop_event.set()

def collect_crypto_data(symbols, interval=10, max_rows=100, stop_event=None):
    """
    Continuously collects and stores cryptocurrency data for specified symbols at given intervals.
    Limits data to max_rows per symbol, updating oldest data when limit is reached.
    
    Args:
        symbols (list): List of cryptocurrency symbols to track
        interval (int): Time in seconds between data collection (default: 10)
        max_rows (int): Maximum number of rows to keep per symbol (default: 100)
    """
    # Load environment variables
    load_dotenv()
    api_key = os.getenv("COINMARKETCAP_API_KEY")
    
    if not api_key:
        raise ValueError("API key not found. Please set COINMARKETCAP_API_KEY in your .env file.")
    
    # Initialize the data fetcher
    fetcher = CryptoDataFetcher(api_key)
    
    print(f"Starting data collection for symbols: {', '.join(symbols)}")
    print(f"Collection interval: {interval} seconds")
    print(f"Maximum rows per symbol: {max_rows}")
    print("Press Ctrl+C to stop the collection process")
    
    try:
        while True:
            if stop_event and stop_event.is_set():
                print("Sync stopped by user.")
                break
            for symbol in symbols:
                if stop_event and stop_event.is_set():
                    print("Sync stopped by user.")
                    break
                try:
                    # Check stop before DB query
                    if stop_event and stop_event.is_set():
                        print("Sync stopped by user.")
                        break
                    result_df = execute_query("SELECT COUNT(*) FROM crypto_prices WHERE symbol = %s", (symbol,))
                    if stop_event and stop_event.is_set():
                        print("Sync stopped by user.")
                        break
                    row_count = result_df.iloc[0, 0]
                    print(f"Fetching data for {symbol}...")
                    api_data = fetcher.fetch_data_for_symbol(symbol)
                    if stop_event and stop_event.is_set():
                        print("Sync stopped by user.")
                        break
                    if row_count >= max_rows:
                        print(f"Row limit reached for {symbol}. Updating oldest record...")
                        # Get the oldest record's ID
                        result_df = execute_query("""
                            SELECT id FROM crypto_prices 
                            WHERE symbol = %s 
                            ORDER BY timestamp ASC 
                            LIMIT 1
                        """, (symbol,))
                        if stop_event and stop_event.is_set():
                            print("Sync stopped by user.")
                            break
                        oldest_id = result_df.iloc[0, 0]
                        # Prepare data for update
                        quote = api_data['data'][symbol]['quote']['USD']
                        ts = time.strftime("%Y-%m-%d %H:%M:%S")
                        # Update the oldest record
                        execute_and_commit("""
                            UPDATE crypto_prices 
                            SET price_usd = %s, 
                                volume_24h_usd = %s, 
                                percent_change_24h = %s, 
                                market_cap_usd = %s, 
                                timestamp = %s
                            WHERE id = %s
                        """, (
                            quote['price'],
                            quote['volume_24h'],
                            quote.get('percent_change_24h'),
                            quote['market_cap'],
                            ts,
                            oldest_id
                        ))
                        print(f"Updated oldest record for {symbol}")
                    else:
                        print(f"Storing new data for {symbol}...")
                        if stop_event and stop_event.is_set():
                            print("Sync stopped by user.")
                            break
                        with get_db_connection() as conn:
                            fetcher.store_data(conn, api_data, symbol)
                        print(f"Successfully stored new data for {symbol}")
                except Exception as e:
                    print(f"Error processing {symbol}: {e}")
            print(f"Waiting {interval} seconds until next collection...")
            # Responsive sleep: check stop_event every 0.2s
            slept = 0
            while slept < interval:
                if stop_event and stop_event.is_set():
                    print("Sync stopped by user.")
                    break
                time.sleep(0.2)
                slept += 0.2
            if stop_event and stop_event.is_set():
                print("Sync stopped by user.")
                break
    except KeyboardInterrupt:
        print("\nData collection stopped by user")
    except Exception as e:
        print(f"An error occurred: {e}")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Collect cryptocurrency data at regular intervals")
    parser.add_argument("symbols", nargs="+", help="Cryptocurrency symbols to track (e.g., BTC ETH XRP)")
    parser.add_argument("-i", "--interval", type=int, default=10, 
                        help="Time interval between data collections in seconds (default: 10)")
    parser.add_argument("-m", "--max-rows", type=int, default=100,
                        help="Maximum number of rows to keep per symbol (default: 100)")
    
    args = parser.parse_args()
    collect_crypto_data(args.symbols, args.interval, args.max_rows)