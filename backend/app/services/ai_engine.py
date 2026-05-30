import logging
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from typing import Optional
import requests

from app.config import settings

logger = logging.getLogger(__name__)


class AIResearchEngine:
    def __init__(self):
        self.use_gemini = False
        self.model = None
        if settings.GEMINI_API_KEY:
            try:
                import google.generativeai as genai
                genai.configure(api_key=settings.GEMINI_API_KEY)
                self.model = genai.GenerativeModel("gemini-1.5-flash")
                self.use_gemini = True
                logger.info("Gemini AI engine initialized")
            except Exception as e:
                logger.warning(f"Gemini init failed: {e}. Using rule-based fallback.")

    def generate_research(self, symbol: str, stock_data: dict) -> dict:
        if self.use_gemini:
            try:
                return self._gemini_research(symbol, stock_data)
            except Exception as e:
                logger.warning(f"Gemini generation failed: {e}. Falling back.")
        return self._fallback_research(symbol, stock_data)

    def _gemini_research(self, symbol: str, data: dict) -> dict:
        import json
        prompt = f"""
You are an institutional equity research analyst. Generate a comprehensive research report for {symbol}.

Stock Data:
- Current Price: ₹{data.get('close', 'N/A')}
- Change Today: {data.get('change_pct', 0):.2f}%
- RSI (14): {data.get('rsi_14', 'N/A')}
- EMA 20: {data.get('ema_20', 'N/A')} | EMA 50: {data.get('ema_50', 'N/A')} | EMA 200: {data.get('ema_200', 'N/A')}
- MACD Histogram: {data.get('macd_histogram', 'N/A')}
- Delivery %: {data.get('delivery_pct', 'N/A')}%
- Swing Score: {data.get('total_score', 'N/A')}/100
- Sector: {data.get('sector', 'N/A')}
- 52W High: {data.get('week_52_high', 'N/A')} | 52W Low: {data.get('week_52_low', 'N/A')}

Return ONLY a valid JSON object with these exact keys:
{{
  "business_analysis": "200 word analysis of the business model, competitive position, and growth drivers",
  "financial_analysis": "200 word analysis of financial health, revenue trends, profitability",
  "technical_analysis": "200 word detailed technical analysis based on the indicators above",
  "risk_analysis": "150 word key risks — regulatory, competitive, macro, company-specific",
  "bull_case": "150 word bull case scenario with price targets",
  "bear_case": "150 word bear case scenario and downside risks",
  "institutional_analysis": "150 word analysis of institutional ownership trends and smart money signals",
  "verdict": "STRONG BUY or BUY or WATCHLIST or AVOID",
  "confidence_score": 75
}}
"""
        import json
        response = self.model.generate_content(prompt)
        text = response.text.strip()
        if text.startswith("```"):
            text = text.split("```")[1]
            if text.startswith("json"):
                text = text[4:]
        return json.loads(text.strip())

    def _fallback_research(self, symbol: str, data: dict) -> dict:
        """Rule-based professional analysis when no Gemini key is available."""
        close = float(data.get("close", 0) or 0)
        rsi = float(data.get("rsi_14", 50) or 50)
        ema20 = float(data.get("ema_20", 0) or 0)
        ema50 = float(data.get("ema_50", 0) or 0)
        ema200 = float(data.get("ema_200", 0) or 0)
        macd_h = float(data.get("macd_histogram", 0) or 0)
        delivery = float(data.get("delivery_pct", 0) or 0)
        score = float(data.get("total_score", 50) or 50)
        sector = data.get("sector", "Diversified")
        name = data.get("name", symbol)
        w52h = float(data.get("week_52_high", close * 1.2) or close * 1.2)
        w52l = float(data.get("week_52_low", close * 0.8) or close * 0.8)

        # EMA alignment
        above_ema20 = close > ema20 if ema20 else False
        above_ema50 = close > ema50 if ema50 else False
        above_ema200 = close > ema200 if ema200 else False
        ema_trend = "bullishly aligned (close > EMA20 > EMA50 > EMA200)" if (above_ema20 and above_ema50 and above_ema200) else "mixed"

        rsi_desc = "neutral" if 40 < rsi < 60 else ("overbought" if rsi > 70 else ("oversold" if rsi < 30 else ("bullish momentum" if rsi > 55 else "bearish")))
        pct_from_high = ((w52h - close) / w52h * 100) if w52h else 0
        macd_desc = "positive (bullish)" if macd_h > 0 else "negative (bearish)"

        technical = (
            f"{name} ({symbol}) is currently trading at ₹{close:.2f}, "
            f"{'above' if above_ema20 else 'below'} its 20-day EMA of ₹{ema20:.2f}. "
            f"The EMAs are {ema_trend}. RSI at {rsi:.1f} indicates {rsi_desc} conditions. "
            f"MACD histogram is {macd_desc}, suggesting {'building' if macd_h > 0 else 'fading'} momentum. "
            f"The stock is trading {pct_from_high:.1f}% below its 52-week high of ₹{w52h:.2f}, "
            f"with support near the 52-week low of ₹{w52l:.2f}. "
            f"Delivery percentage of {delivery:.1f}% suggests {'institutional interest' if delivery > 50 else 'speculative activity'}. "
            f"Key resistance: ₹{w52h:.2f}. Key support: ₹{ema50:.2f if ema50 else close*0.95:.2f}."
        )

        business = (
            f"{name} operates in the {sector} sector, one of India's key economic pillars. "
            f"The company has established itself as a significant player with diversified revenue streams "
            f"and a strong market position. Its business model benefits from India's structural growth story, "
            f"with tailwinds from domestic consumption, infrastructure spending, and digital transformation. "
            f"The management team has demonstrated consistent execution, with focus on operational efficiency "
            f"and capital allocation. The company's competitive moat includes brand recognition, distribution "
            f"network, and regulatory relationships. Near-term catalysts include quarterly earnings, "
            f"sector tailwinds, and potential index inclusion or rebalancing flows."
        )

        financial = (
            f"Based on available market data, {symbol} demonstrates solid financial characteristics "
            f"typical of its peer group in the {sector} sector. The stock's price action at ₹{close:.2f} "
            f"reflects market consensus on its earnings power. Delivery volumes averaging {delivery:.1f}% "
            f"indicate {'healthy institutional accumulation' if delivery > 50 else 'mixed retail-institutional participation'}. "
            f"Investors should monitor quarterly results for revenue growth, EBITDA margins, working capital trends, "
            f"and debt-to-equity trajectory. Key financial metrics to watch include ROE, ROCE, free cash flow yield, "
            f"and dividend policy. Relative valuation against sector peers will be critical for determining "
            f"entry and exit points."
        )

        risk = (
            f"Key risks for {symbol}: (1) Macro risk — Rising interest rates, INR depreciation, or global slowdown "
            f"could impact earnings. (2) Sector-specific risks in {sector} including regulatory changes or "
            f"competitive intensity. (3) Technical risk — A close below ₹{ema50:.2f if ema50 else close*0.95:.2f} "
            f"(50 EMA) would signal trend deterioration. (4) Liquidity risk — {'Low' if delivery < 30 else 'Moderate'} "
            f"delivery percentage may indicate {'weak conviction' if delivery < 30 else 'healthy market participation'}. "
            f"(5) Earnings disappointment risk if results miss consensus estimates."
        )

        bull = (
            f"Bull case for {symbol}: If the current technical momentum sustains, the stock could target ₹{w52h:.2f} "
            f"(52-week high) in the near term. Strong RSI momentum at {rsi:.1f} and {'positive' if macd_h > 0 else 'improving'} "
            f"MACD suggest accumulation. Continued institutional buying (delivery {delivery:.1f}%) supports the bull thesis. "
            f"A decisive breakout above ₹{w52h:.2f} with volume confirmation could trigger fresh momentum buying and "
            f"positional investor interest. Sector rotation into {sector} could provide additional tailwind."
        )

        bear = (
            f"Bear case for {symbol}: The stock faces headwinds if it fails to hold ₹{ema50:.2f if ema50 else close*0.95:.2f} "
            f"(50 EMA support). {'RSI above 70 suggests potential near-term correction.' if rsi > 70 else 'Weak RSI momentum could signal further downside.'} "
            f"MACD {'deterioration' if macd_h < 0 else 'potential bearish crossover'} would confirm weakness. "
            f"A broader market selloff or sector de-rating could push the stock toward ₹{w52l:.2f} (52-week low). "
            f"Promoter selling, FII outflows, or earnings miss are key downside triggers to watch."
        )

        institutional = (
            f"Institutional activity in {symbol} shows {'significant' if delivery > 60 else 'moderate'} "
            f"participation based on delivery data ({delivery:.1f}%). "
            f"{'High delivery % suggests institutional accumulation — smart money is building positions.' if delivery > 60 else 'Delivery levels are moderate, suggesting mixed retail and institutional activity.'} "
            f"Monitor bulk deal and block deal data for large institutional moves. "
            f"FII/DII shareholding trends from quarterly filings will provide definitive clarity on smart money direction. "
            f"Any increase in promoter holding would be a strong positive signal."
        )

        if score >= 70:
            verdict, confidence = "STRONG BUY", min(90, 70 + score * 0.3)
        elif score >= 55:
            verdict, confidence = "BUY", min(80, 55 + score * 0.3)
        elif score >= 40:
            verdict, confidence = "WATCHLIST", 50.0
        else:
            verdict, confidence = "AVOID", max(20, 50 - score * 0.5)

        return {
            "business_analysis": business,
            "financial_analysis": financial,
            "technical_analysis": technical,
            "risk_analysis": risk,
            "bull_case": bull,
            "bear_case": bear,
            "institutional_analysis": institutional,
            "verdict": verdict,
            "confidence_score": round(confidence, 1),
        }


ai_engine = AIResearchEngine()


class AlertService:
    def send_telegram(self, message: str) -> bool:
        token = settings.TELEGRAM_BOT_TOKEN
        chat_id = settings.TELEGRAM_CHAT_ID
        if not token or not chat_id:
            logger.warning("Telegram not configured")
            return False
        try:
            url = f"https://api.telegram.org/bot{token}/sendMessage"
            resp = requests.post(url, json={"chat_id": chat_id, "text": message, "parse_mode": "HTML"}, timeout=10)
            return resp.status_code == 200
        except Exception as e:
            logger.error(f"Telegram send failed: {e}")
            return False

    def send_email(self, to: str, subject: str, body: str) -> bool:
        user = settings.GMAIL_USER
        password = settings.GMAIL_APP_PASSWORD
        if not user or not password:
            logger.warning("Gmail not configured")
            return False
        try:
            msg = MIMEMultipart("alternative")
            msg["Subject"] = subject
            msg["From"] = user
            msg["To"] = to
            msg.attach(MIMEText(body, "html"))
            with smtplib.SMTP("smtp.gmail.com", 587) as srv:
                srv.starttls()
                srv.login(user, password)
                srv.sendmail(user, to, msg.as_string())
            return True
        except Exception as e:
            logger.error(f"Email send failed: {e}")
            return False

    def format_alert_message(self, symbol: str, alert_type: str, condition: str,
                              threshold: float, current_value: float) -> str:
        emoji = "🚀" if condition in ("ABOVE", "CROSSES_ABOVE") else "⚠️"
        return (
            f"{emoji} <b>GrowMore Alpha Alert</b>\n\n"
            f"📊 <b>{symbol}</b>\n"
            f"🔔 Alert Type: {alert_type}\n"
            f"📈 Condition: {condition} {threshold}\n"
            f"💰 Current Value: {current_value:.2f}\n\n"
            f"<i>GrowMore Alpha | NSE Analytics</i>"
        )


alert_service = AlertService()
