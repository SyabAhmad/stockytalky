import pandas as pd
from db.get_connection import get_db_connection
from agents.crypto_agents import CoinAnalysisAgent, InvestmentRationaleAgent, MarketSummaryAgent, enhance_prompt_with_data
from db.query_utils import execute_query

# This function replaces the Streamlit UI logic and is designed to be called from a frontend.
# It returns all data needed for the chatbot interface as a dictionary.

def get_available_symbols():
    symbols_df = execute_query("SELECT DISTINCT symbol FROM crypto_prices")
    return symbols_df['symbol'].tolist() if not symbols_df.empty else []

def get_coin_summary(symbol):
    """Get a comprehensive summary of a cryptocurrency from the database (returns dict)"""
    try:
        conn = get_db_connection()
        latest_query = f"""
        SELECT * FROM crypto_prices 
        WHERE symbol = '{symbol}' 
        ORDER BY timestamp DESC 
        LIMIT 1
        """
        latest_data = pd.read_sql(latest_query, conn)
        history_query = f"""
        SELECT * FROM crypto_prices 
        WHERE symbol = '{symbol}' 
        ORDER BY timestamp DESC 
        LIMIT 30
        """
        historical_data = pd.read_sql(history_query, conn)
        conn.close()
        if latest_data.empty:
            return {"error": f"No data available for {symbol}."}
        if len(historical_data) > 1:
            price_change_7d = ((latest_data['price_usd'].iloc[0] / historical_data['price_usd'].iloc[min(7, len(historical_data)-1)]) - 1) * 100
            volume_trend = historical_data['volume_24h_usd'].pct_change().mean() * 100
            volatility = historical_data['price_usd'].pct_change().std() * 100
        else:
            price_change_7d = 0
            volume_trend = 0
            volatility = 0
        return {
            "symbol": symbol,
            "price": float(latest_data['price_usd'].iloc[0]),
            "change_24h": float(latest_data['percent_change_24h'].iloc[0]),
            "market_cap": float(latest_data['market_cap_usd'].iloc[0]),
            "volume_24h": float(latest_data['volume_24h_usd'].iloc[0]),
            "price_change_7d": float(price_change_7d),
            "volume_trend": float(volume_trend),
            "volatility": float(volatility),
            "last_updated": str(latest_data['timestamp'].iloc[0])
        }
    except Exception as e:
        return {"error": f"Error retrieving data for {symbol}: {str(e)}"}

def get_price(symbol):
    try:
        conn = get_db_connection()
        price_query = f"""
        SELECT price_usd, timestamp FROM crypto_prices
        WHERE symbol = '{symbol}'
        ORDER BY timestamp DESC
        LIMIT 1
        """
        price_data = pd.read_sql(price_query, conn)
        conn.close()
        if not price_data.empty:
            return {
                "symbol": symbol,
                "price": float(price_data['price_usd'].iloc[0]),
                "timestamp": str(price_data['timestamp'].iloc[0])
            }
        else:
            return {"error": f"No price data for {symbol}."}
    except Exception as e:
        return {"error": f"Error retrieving price for {symbol}: {str(e)}"}

def get_investment_advice(symbol, prompt, agent=None):
    try:
        conn = get_db_connection()
        data_query = f"""
        SELECT * FROM crypto_prices
        WHERE symbol = '{symbol}'
        ORDER BY timestamp DESC
        LIMIT 1
        """
        crypto_data = pd.read_sql(data_query, conn)
        conn.close()
        if not crypto_data.empty:
            if agent is None:
                agent = InvestmentRationaleAgent()
            enhanced_prompt = enhance_prompt_with_data(
                agent,
                f"The user is asking: '{prompt}' about {symbol}. Provide investment analysis for {symbol}.",
                crypto_data.iloc[0].to_dict()
            )
            response = agent.ask(enhanced_prompt)
            return {"symbol": symbol, "advice": response}
        else:
            return {"error": f"Not enough data for {symbol} to give investment advice."}
    except Exception as e:
        return {"error": f"Error during investment advice: {str(e)}"}

def get_market_summary(prompt, agent=None):
    if agent is None:
        agent = MarketSummaryAgent()
    try:
        response = agent.ask(prompt)
        return {"summary": response}
    except Exception as e:
        return {"error": f"Error getting market summary: {str(e)}"}

def get_general_coin_analysis(symbol, prompt, agent=None):
    try:
        conn = get_db_connection()
        data_query = f"""
        SELECT * FROM crypto_prices
        WHERE symbol = '{symbol}'
        ORDER BY timestamp DESC
        LIMIT 1
        """
        crypto_data = pd.read_sql(data_query, conn)
        conn.close()
        if not crypto_data.empty:
            if agent is None:
                agent = CoinAnalysisAgent()
            enhanced_prompt = enhance_prompt_with_data(
                agent,
                f"General query about {symbol}: {prompt}",
                crypto_data.iloc[0].to_dict()
            )
            response = agent.ask(enhanced_prompt)
            return {"symbol": symbol, "analysis": response}
        else:
            return {"error": f"Not enough data for {symbol} to provide analysis."}
    except Exception as e:
        return {"error": f"Error during coin analysis: {str(e)}"}

def get_greeting():
    return {
        "greeting": (
            "Hello! I'm your Crypto Assistant. I can help you with:\n"
            "- Summaries of cryptocurrencies\n"
            "- Current price information\n"
            "- Investment recommendations\n"
            "- Market trends and analysis\n"
            "Try asking about a specific cryptocurrency like 'Tell me about BTC' or 'Should I invest in ETH?'"
        )
    }

def process_chatbot_message(prompt, selected_symbol=None, chat_history=None, agents=None):
    """
    Main entrypoint for the chatbot backend.
    Args:
        prompt (str): User's message.
        selected_symbol (str|None): Symbol selected by user in frontend.
        chat_history (list): Previous chat messages (optional, not used for stateful LLMs).
        agents (dict): Optionally pass initialized agents to persist context.
    Returns:
        dict: { "role": "assistant", "content": ... } or error
    """
    available_symbols = get_available_symbols()
    if agents is None:
        agents = {
            "coin_agent": CoinAnalysisAgent(),
            "rationale_agent": InvestmentRationaleAgent(),
            "summary_agent": MarketSummaryAgent()
        }

    # Try to determine symbol from dropdown or prompt
    active_symbol = selected_symbol
    if not active_symbol:
        for sym in available_symbols:
            if sym.upper() in prompt.upper():
                active_symbol = sym
                break

    prompt_lower = prompt.lower()

    # Routing logic
    if "summary" in prompt_lower:
        if active_symbol:
            return {"role": "assistant", "content": get_coin_summary(active_symbol)}
        else:
            return {"role": "assistant", "content": "Please specify a cryptocurrency for summary (e.g., 'summary of BTC')."}

    elif "price" in prompt_lower:
        if active_symbol:
            return {"role": "assistant", "content": get_price(active_symbol)}
        else:
            return {"role": "assistant", "content": "Please specify a cryptocurrency for price information (e.g., 'price of ETH')."}

    elif any(term in prompt_lower for term in ["invest", "buy", "sell", "hold", "should i"]):
        if active_symbol:
            return {"role": "assistant", "content": get_investment_advice(active_symbol, prompt, agents["rationale_agent"])}
        else:
            return {"role": "assistant", "content": "Please specify which cryptocurrency you're interested in for investment advice."}

    elif any(term in prompt_lower for term in ["market", "trend", "overview", "happening"]):
        return {"role": "assistant", "content": get_market_summary(prompt, agents["summary_agent"])}

    elif any(greeting in prompt_lower for greeting in ["hello", "hi", "hey", "greetings"]):
        return {"role": "assistant", "content": get_greeting()}

    elif active_symbol:
        return {"role": "assistant", "content": get_general_coin_analysis(active_symbol, prompt, agents["coin_agent"])}

    else:
        # Fallback: generic agent response
        return {"role": "assistant", "content": agents["coin_agent"].ask(prompt)}

# Example