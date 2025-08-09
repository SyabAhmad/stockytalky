import pandas as pd
import numpy as np
from sklearn.preprocessing import MinMaxScaler
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor
from sklearn.linear_model import ElasticNet
from sklearn.model_selection import train_test_split, KFold
from db.get_connection import get_db_connection
from db.query_utils import execute_query

def get_crypto_visualization_data(selected_symbols=None, model_type="Ensemble Model"):
    """
    Returns all visualization and recommendation data as dicts for the frontend.
    Args:
        selected_symbols (list[str]): List of symbols to include. If None, use top 5.
        model_type (str): "Ensemble Model", "Simple Trend Analysis", or "Technical Indicators"
    Returns:
        dict: {
            "price_history": {...},
            "volume_history": {...},
            "market_cap": {...},
            "recommendations": [...],
            "model_performance": {...} (if Ensemble Model)
        }
    """
    df = execute_query("""
    SELECT symbol, price_usd, volume_24h_usd, percent_change_24h, 
           market_cap_usd, timestamp 
    FROM crypto_prices 
    ORDER BY timestamp DESC
    LIMIT 2500
    """)
    if df.empty:
        return {"error": "No data available. Please collect some data first."}

    symbols = df['symbol'].unique().tolist()
    if not selected_symbols:
        selected_symbols = symbols[:min(5, len(symbols))]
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

    # Market Cap Comparison (latest)
    latest_data = df.sort_values('timestamp').drop_duplicates(subset=['symbol'], keep='last')
    latest_filtered = latest_data[latest_data['symbol'].isin(selected_symbols)]
    market_cap = {
        "symbol": latest_filtered['symbol'].tolist(),
        "market_cap_usd": latest_filtered['market_cap_usd'].tolist()
    }

    # ML-Based Investment Recommendations
    recommendations = []
    model_performance = {}

    # --- ML/Analysis logic ---
    def calculate_rsi(prices, window=14):
        delta = prices.diff()
        gain = delta.where(delta > 0, 0).rolling(window=window).mean()
        loss = -delta.where(delta < 0, 0).rolling(window=window).mean()
        rs = gain / loss
        rsi = 100 - (100 / (1 + rs))
        return rsi.iloc[-1] if not pd.isna(rsi.iloc[-1]) else 50

    def calculate_macd(prices, fast=12, slow=26):
        if len(prices) < slow:
            return 0
        fast_ema = prices.ewm(span=fast, adjust=False).mean()
        slow_ema = prices.ewm(span=slow, adjust=False).mean()
        macd = fast_ema - slow_ema
        return macd.iloc[-1]

    def normalize_features(df, columns):
        result = df.copy()
        for column in columns:
            if result[column].std() > 0:
                result[column] = (result[column] - result[column].min()) / (result[column].max() - result[column].min())
            else:
                result[column] = 0
        return result

    if model_type == "Ensemble Model":
        all_features = []
        future_returns = []
        for symbol in df['symbol'].unique():
            symbol_data = df[df['symbol'] == symbol].sort_values('timestamp')
            if len(symbol_data) < 20:
                continue
            for i in range(15, len(symbol_data)-5):
                window_short = symbol_data.iloc[i-5:i]
                window_med = symbol_data.iloc[i-10:i]
                window_long = symbol_data.iloc[i-15:i]
                future = symbol_data.iloc[i+5] if i+5 < len(symbol_data) else symbol_data.iloc[-1]
                features = {
                    'symbol': symbol,
                    'current_price': window_short['price_usd'].iloc[-1],
                    'price_mean_5d': window_short['price_usd'].mean(),
                    'price_mean_10d': window_med['price_usd'].mean(),
                    'price_std_5d': window_short['price_usd'].std(),
                    'price_std_10d': window_med['price_usd'].std(),
                    'volume_mean_5d': window_short['volume_24h_usd'].mean(),
                    'volume_mean_10d': window_med['volume_24h_usd'].mean(),
                    'volume_std_5d': window_short['volume_24h_usd'].std(),
                    'price_trend_5d': window_short['price_usd'].pct_change().mean() * 100,
                    'price_trend_10d': window_med['price_usd'].pct_change().mean() * 100,
                    'volume_trend_5d': window_short['volume_24h_usd'].pct_change().mean() * 100,
                    'price_to_ma_ratio': window_short['price_usd'].iloc[-1] / window_long['price_usd'].mean() if window_long['price_usd'].mean() > 0 else 1,
                    'rsi': calculate_rsi(window_long['price_usd']),
                    'macd': calculate_macd(window_long['price_usd']),
                    'market_cap': window_short['market_cap_usd'].iloc[-1],
                    'market_cap_trend': window_short['market_cap_usd'].pct_change().mean() * 100,
                }
                future_return = ((future['price_usd'] / window_short['price_usd'].iloc[-1]) - 1) * 100
                if (not pd.isna(future_return) and 
                    not any(pd.isna(val) for val in features.values() if not isinstance(val, str))):
                    all_features.append(features)
                    future_returns.append(future_return)
        if len(all_features) < 30:
            return {"error": "Not enough historical data to train model. Collect more data points."}
        feature_df = pd.DataFrame(all_features)
        feature_df['future_return'] = future_returns
        X_cols = [col for col in feature_df.columns if col not in ['symbol', 'future_return']]
        feature_df[X_cols] = feature_df[X_cols].fillna(0)
        feature_df = normalize_features(feature_df, X_cols)
        X = feature_df[X_cols]
        y = feature_df['future_return']
        kf = KFold(n_splits=5, shuffle=True, random_state=42)
        models = {
            'random_forest': RandomForestRegressor(n_estimators=100, max_depth=10, random_state=42),
            'gradient_boosting': GradientBoostingRegressor(n_estimators=100, learning_rate=0.1, random_state=42),
            'elastic_net': ElasticNet(alpha=0.1, l1_ratio=0.5, random_state=42)
        }
        model_scores = {}
        best_model_name = None
        best_score = -float('inf')
        for name, model in models.items():
            fold_scores = []
            for train_idx, test_idx in kf.split(X):
                X_train, X_test = X.iloc[train_idx], X.iloc[test_idx]
                y_train, y_test = y.iloc[train_idx], y.iloc[test_idx]
                model.fit(X_train, y_train)
                score = model.score(X_test, y_test)
                fold_scores.append(score)
            avg_score = np.mean(fold_scores)
            model_scores[name] = avg_score
            if avg_score > best_score:
                best_score = avg_score
                best_model_name = name
        best_model = models[best_model_name]
        best_model.fit(X, y)
        feature_importance = None
        if hasattr(best_model, 'feature_importances_'):
            importances = best_model.feature_importances_
            feature_importance = [
                {"feature": col, "importance": float(imp)}
                for col, imp in zip(X_cols, importances)
            ]
        # Generate predictions for current state of each coin
        prediction_data = []
        for symbol in df['symbol'].unique():
            symbol_data = df[df['symbol'] == symbol].sort_values('timestamp')
            if len(symbol_data) < 15:
                continue
            recent_short = symbol_data.iloc[-5:]
            recent_med = symbol_data.iloc[-10:] if len(symbol_data) >= 10 else symbol_data
            recent_long = symbol_data.iloc[-15:] if len(symbol_data) >= 15 else symbol_data
            pred_features = {
                'symbol': symbol,
                'current_price': recent_short['price_usd'].iloc[-1],
                'price_mean_5d': recent_short['price_usd'].mean(),
                'price_mean_10d': recent_med['price_usd'].mean(),
                'price_std_5d': recent_short['price_usd'].std(),
                'price_std_10d': recent_med['price_usd'].std(),
                'volume_mean_5d': recent_short['volume_24h_usd'].mean(),
                'volume_mean_10d': recent_med['volume_24h_usd'].mean(),
                'volume_std_5d': recent_short['volume_24h_usd'].std(),
                'price_trend_5d': recent_short['price_usd'].pct_change().mean() * 100,
                'price_trend_10d': recent_med['price_usd'].pct_change().mean() * 100,
                'volume_trend_5d': recent_short['volume_24h_usd'].pct_change().mean() * 100,
                'price_to_ma_ratio': recent_short['price_usd'].iloc[-1] / recent_long['price_usd'].mean() if recent_long['price_usd'].mean() > 0 else 1,
                'rsi': calculate_rsi(recent_long['price_usd']),
                'macd': calculate_macd(recent_long['price_usd']),
                'market_cap': recent_short['market_cap_usd'].iloc[-1],
                'market_cap_trend': recent_short['market_cap_usd'].pct_change().mean() * 100,
            }
            X_pred = pd.DataFrame([pred_features])
            X_pred = X_pred[X_cols].fillna(0)
            pred_features['predicted_return'] = float(best_model.predict(X_pred)[0])
            # Confidence: number of positive signals
            signals = []
            if pred_features['price_trend_5d'] > 0: signals.append(1)
            if pred_features['volume_trend_5d'] > 0: signals.append(1)
            if pred_features['rsi'] < 30: signals.append(1)
            if pred_features['macd'] > 0: signals.append(1)
            confidence = 0.5 + 0.1 * sum(signals)
            pred_features['confidence'] = min(1.0, confidence)
            prediction_data.append(pred_features)
        pred_df = pd.DataFrame(prediction_data)
        top_recommendations = pred_df.sort_values('predicted_return', ascending=False).head(5)
        for _, row in top_recommendations.iterrows():
            recommendations.append({
                "symbol": row['symbol'],
                "current_price": float(row['current_price']),
                "predicted_return": float(row['predicted_return']),
                "confidence": float(row['confidence']),
                "rsi": float(row['rsi']),
                "macd": float(row['macd']),
                "price_trend_5d": float(row['price_trend_5d']),
                "volume_trend_5d": float(row['volume_trend_5d']),
                "recommendation": (
                    "Strong Buy" if row['predicted_return'] > 5 else
                    "Buy" if row['predicted_return'] > 2 else
                    "Hold" if row['predicted_return'] > 0 else
                    "Watch"
                )
            })
        model_performance = {
            "model_scores": model_scores,
            "best_model": best_model_name,
            "feature_importance": feature_importance
        }
    elif model_type == "Simple Trend Analysis":
        prediction_data = []
        for symbol in df['symbol'].unique():
            symbol_data = df[df['symbol'] == symbol].sort_values('timestamp')
            if len(symbol_data) < 5:
                continue
            recent = symbol_data.iloc[-10:] if len(symbol_data) >= 10 else symbol_data
            price_trend = recent['price_usd'].pct_change().mean() * 100
            volume_trend = recent['volume_24h_usd'].pct_change().mean() * 100
            volatility = recent['price_usd'].pct_change().std() * 100
            trend_score = (
                price_trend * 0.5 + 
                volume_trend * 0.3 + 
                (10 - min(volatility, 10)) * 0.2
            )
            delta = recent['price_usd'].diff()
            gain = delta.where(delta > 0, 0).mean()
            loss = -delta.where(delta < 0, 0).mean()
            if loss != 0:
                rs = gain / loss
                rsi = 100 - (100 / (1 + rs))
            else:
                rsi = 50
            if rsi > 70:
                trend_score *= 0.7
            elif rsi < 30:
                trend_score *= 1.3
            prediction_data.append({
                'symbol': symbol,
                'current_price': recent['price_usd'].iloc[-1],
                'price_trend': price_trend,
                'volume_trend': volume_trend,
                'volatility': volatility,
                'rsi': rsi,
                'predicted_return': trend_score,
                'confidence': 0.7
            })
        pred_df = pd.DataFrame(prediction_data)
        top_recommendations = pred_df.sort_values('predicted_return', ascending=False).head(5)
        for _, row in top_recommendations.iterrows():
            recommendations.append({
                "symbol": row['symbol'],
                "current_price": float(row['current_price']),
                "predicted_return": float(row['predicted_return']),
                "confidence": float(row['confidence']),
                "rsi": float(row['rsi']),
                "price_trend": float(row['price_trend']),
                "volume_trend": float(row['volume_trend']),
                "volatility": float(row['volatility']),
                "recommendation": (
                    "Strong Buy" if row['predicted_return'] > 5 else
                    "Buy" if row['predicted_return'] > 2 else
                    "Hold" if row['predicted_return'] > 0 else
                    "Watch"
                )
            })
    else:  # Technical Indicators
        prediction_data = []
        for symbol in df['symbol'].unique():
            symbol_data = df[df['symbol'] == symbol].sort_values('timestamp')
            if len(symbol_data) < 20:
                continue
            prices = symbol_data['price_usd']
            volumes = symbol_data['volume_24h_usd']
            sma_short = prices.rolling(5).mean().iloc[-1]
            sma_med = prices.rolling(10).mean().iloc[-1]
            sma_long = prices.rolling(20).mean().iloc[-1]
            current_price = prices.iloc[-1]
            price_above_sma_short = current_price > sma_short
            price_above_sma_med = current_price > sma_med
            price_above_sma_long = current_price > sma_long
            short_above_med = sma_short > sma_med
            med_above_long = sma_med > sma_long
            delta = prices.diff()
            gain = delta.where(delta > 0, 0).rolling(window=14).mean().iloc[-1]
            loss = -delta.where(delta < 0, 0).rolling(window=14).mean().iloc[-1]
            if loss != 0:
                rs = gain / loss
                rsi = 100 - (100 / (1 + rs))
            else:
                rsi = 50
            ema_fast = prices.ewm(span=12, adjust=False).mean()
            ema_slow = prices.ewm(span=26, adjust=False).mean()
            macd = ema_fast.iloc[-1] - ema_slow.iloc[-1]
            macd_signal = (ema_fast - ema_slow).ewm(span=9, adjust=False).mean().iloc[-1]
            macd_hist = macd - macd_signal
            vol_trend = volumes.pct_change().rolling(5).mean().iloc[-1] * 100
            tech_score = 0
            if price_above_sma_short: tech_score += 1
            if price_above_sma_med: tech_score += 1
            if price_above_sma_long: tech_score += 1
            if short_above_med: tech_score += 1
            if med_above_long: tech_score += 1
            if rsi < 30: tech_score += 2
            elif rsi < 50: tech_score += 1
            elif rsi > 70: tech_score -= 2
            elif rsi > 60: tech_score -= 1
            if macd > 0 and macd_hist > 0: tech_score += 2
            elif macd > 0: tech_score += 1
            elif macd < 0 and macd_hist < 0: tech_score -= 2
            elif macd < 0: tech_score -= 1
            if vol_trend > 0 and tech_score > 0: tech_score += 1
            if vol_trend < 0 and tech_score < 0: tech_score -= 1
            predicted_return = tech_score * 1.5
            confidence = min(0.95, 0.5 + abs(tech_score) * 0.05)
            prediction_data.append({
                'symbol': symbol,
                'current_price': current_price,
                'sma_ratio': current_price / sma_med if sma_med > 0 else 1,
                'rsi': rsi,
                'macd': macd,
                'volume_trend': vol_trend,
                'tech_score': tech_score,
                'predicted_return': predicted_return,
                'confidence': confidence
            })
        pred_df = pd.DataFrame(prediction_data)
        top_recommendations = pred_df.sort_values('predicted_return', ascending=False).head(5)
        for _, row in top_recommendations.iterrows():
            recommendations.append({
                "symbol": row['symbol'],
                "current_price": float(row['current_price']),
                "predicted_return": float(row['predicted_return']),
                "confidence": float(row['confidence']),
                "rsi": float(row['rsi']),
                "macd": float(row['macd']),
                "volume_trend": float(row['volume_trend']),
                "tech_score": float(row['tech_score']),
                "recommendation": (
                    "Strong Buy" if row['predicted_return'] > 5 else
                    "Buy" if row['predicted_return'] > 2 else
                    "Hold" if row['predicted_return'] > 0 else
                    "Watch"
                )
            })

    return {
        "price_history": price_history,
        "volume_history": volume_history,
        "market_cap": market_cap,
        "recommendations": recommendations,
        "model_performance": model_performance
    }