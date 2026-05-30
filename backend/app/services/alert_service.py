"""
Alert Service for GrowMore Alpha.
Handles Telegram notifications, email alerts, and threshold-based alert firing.
"""
from __future__ import annotations

import logging
import smtplib
from datetime import datetime, timezone
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from typing import Optional

import requests
from sqlalchemy.orm import Session
from sqlalchemy import text

from app.config import settings

logger = logging.getLogger(__name__)


class AlertService:
    """Manages all outbound alert channels."""

    # ------------------------------------------------------------------
    # Telegram
    # ------------------------------------------------------------------
    def send_telegram(self, message: str) -> bool:
        """
        Send a message via Telegram Bot API.
        Returns True on success, False on failure.
        """
        token = settings.TELEGRAM_BOT_TOKEN
        chat_id = settings.TELEGRAM_CHAT_ID
        if not token or not chat_id:
            logger.debug("Telegram not configured — skipping notification.")
            return False
        try:
            url = f"https://api.telegram.org/bot{token}/sendMessage"
            payload = {
                "chat_id": chat_id,
                "text": message,
                "parse_mode": "HTML",
                "disable_web_page_preview": True,
            }
            resp = requests.post(url, json=payload, timeout=10)
            if resp.status_code == 200 and resp.json().get("ok"):
                logger.info("Telegram alert sent successfully.")
                return True
            logger.warning(f"Telegram API error: {resp.status_code} — {resp.text}")
        except Exception as exc:
            logger.error(f"Telegram send failed: {exc}")
        return False

    # ------------------------------------------------------------------
    # Email
    # ------------------------------------------------------------------
    def send_email(self, to: str, subject: str, body: str) -> bool:
        """
        Send an HTML email via Gmail SMTP (TLS on port 587).
        Returns True on success.
        """
        gmail_user = settings.GMAIL_USER
        app_password = settings.GMAIL_APP_PASSWORD
        if not gmail_user or not app_password:
            logger.debug("Gmail not configured — skipping email.")
            return False
        try:
            msg = MIMEMultipart("alternative")
            msg["From"] = f"GrowMore Alpha <{gmail_user}>"
            msg["To"] = to
            msg["Subject"] = subject

            # Plain-text fallback
            plain_body = body.replace("<br>", "\n").replace("<b>", "").replace("</b>", "")
            msg.attach(MIMEText(plain_body, "plain"))
            msg.attach(MIMEText(body, "html"))

            with smtplib.SMTP("smtp.gmail.com", 587, timeout=15) as server:
                server.ehlo()
                server.starttls()
                server.login(gmail_user, app_password)
                server.sendmail(gmail_user, to, msg.as_string())

            logger.info(f"Email sent to {to}: {subject}")
            return True
        except smtplib.SMTPAuthenticationError:
            logger.error("Gmail SMTP authentication failed — check GMAIL_APP_PASSWORD.")
        except Exception as exc:
            logger.error(f"Email send failed: {exc}")
        return False

    # ------------------------------------------------------------------
    # Alert message formatter
    # ------------------------------------------------------------------
    def format_alert_message(
        self,
        symbol: str,
        alert_type: str,
        condition: str,
        threshold: float,
        current_value: float,
    ) -> str:
        """Return a formatted Telegram-ready alert message."""
        direction = "above" if current_value >= threshold else "below"
        emoji_map = {
            "price_above": "🚀",
            "price_below": "🔻",
            "rsi_above": "⚡",
            "rsi_below": "🛡️",
            "volume_surge": "📊",
            "delivery_high": "🏦",
            "macd_crossover": "✨",
            "swing_score": "🎯",
        }
        emoji = emoji_map.get(alert_type, "🔔")
        timestamp = datetime.now(timezone.utc).strftime("%d %b %Y %H:%M UTC")

        return (
            f"{emoji} <b>GrowMore Alpha Alert</b>\n"
            f"━━━━━━━━━━━━━━━━━━\n"
            f"<b>Symbol:</b> {symbol}\n"
            f"<b>Alert:</b> {alert_type.replace('_', ' ').title()}\n"
            f"<b>Condition:</b> {condition}\n"
            f"<b>Threshold:</b> {threshold}\n"
            f"<b>Current:</b> {current_value:.4f} ({direction} threshold)\n"
            f"<b>Time:</b> {timestamp}\n"
            f"━━━━━━━━━━━━━━━━━━\n"
            f"<i>Powered by GrowMore Alpha</i>"
        )

    # ------------------------------------------------------------------
    # Auto-fire alerts from DB
    # ------------------------------------------------------------------
    def check_and_fire_alerts(self, db: Session) -> int:
        """
        Scan active user alerts against latest market data.
        Fire triggered alerts via the configured channel.
        Returns number of alerts fired.
        """
        fired_count = 0
        try:
            # Try to read from alerts table if it exists
            alerts = db.execute(
                text(
                    """
                    SELECT id, user_id, symbol, alert_type, condition, threshold,
                           channel, email_address
                    FROM user_alerts
                    WHERE is_active = true
                      AND (triggered_at IS NULL OR triggered_at < NOW() - INTERVAL '24 hours')
                    LIMIT 500
                    """
                )
            ).fetchall()
        except Exception:
            # Table might not exist yet — silently skip
            logger.debug("user_alerts table not found — skipping alert check.")
            return 0

        for alert in alerts:
            alert_dict = dict(alert._mapping)
            symbol = alert_dict["symbol"]
            alert_type = alert_dict["alert_type"]
            condition = alert_dict["condition"]
            threshold = float(alert_dict["threshold"])

            # Fetch current value for the relevant metric
            current_value = self._get_current_value(symbol, alert_type, db)
            if current_value is None:
                continue

            triggered = self._evaluate_condition(condition, current_value, threshold)
            if not triggered:
                continue

            # Build and send message
            msg = self.format_alert_message(symbol, alert_type, condition, threshold, current_value)
            channel = alert_dict.get("channel", "telegram")

            success = False
            if channel == "telegram":
                success = self.send_telegram(msg)
            elif channel == "email":
                email_addr = alert_dict.get("email_address", "")
                if email_addr:
                    success = self.send_email(
                        to=email_addr,
                        subject=f"[GrowMore Alpha] {symbol} — {alert_type.replace('_', ' ').title()} Alert",
                        body=msg.replace("\n", "<br>"),
                    )

            if success:
                fired_count += 1
                # Mark as triggered
                try:
                    db.execute(
                        text(
                            "UPDATE user_alerts SET triggered_at = NOW() WHERE id = :id"
                        ),
                        {"id": alert_dict["id"]},
                    )
                    db.commit()
                except Exception as exc:
                    logger.warning(f"Could not update triggered_at for alert {alert_dict['id']}: {exc}")

        return fired_count

    # ------------------------------------------------------------------
    # Internals
    # ------------------------------------------------------------------
    def _get_current_value(
        self, symbol: str, alert_type: str, db: Session
    ) -> Optional[float]:
        """Fetch the current metric value for a given alert type."""
        metric_map = {
            "price_above": "p.close",
            "price_below": "p.close",
            "rsi_above": "i.rsi_14",
            "rsi_below": "i.rsi_14",
            "volume_surge": "p.volume",
            "delivery_high": "d.delivery_pct",
            "macd_crossover": "i.macd_histogram",
            "swing_score": "sw.total_score",
            "change_pct": "p.change_pct",
        }
        col = metric_map.get(alert_type, "p.close")
        try:
            row = db.execute(
                text(
                    f"""
                    SELECT {col} AS val
                    FROM daily_prices p
                    LEFT JOIN indicators i ON i.symbol = p.symbol
                        AND i.trade_date = p.trade_date
                    LEFT JOIN delivery_data d ON d.symbol = p.symbol
                        AND d.trade_date = p.trade_date
                    LEFT JOIN swing_scores sw ON sw.symbol = p.symbol
                        AND sw.score_date = p.trade_date
                    WHERE p.symbol = :symbol
                      AND p.trade_date = (SELECT MAX(trade_date) FROM daily_prices)
                    LIMIT 1
                    """
                ),
                {"symbol": symbol},
            ).fetchone()
            return float(row[0]) if row and row[0] is not None else None
        except Exception as exc:
            logger.warning(f"Could not fetch current value for {symbol}/{alert_type}: {exc}")
            return None

    @staticmethod
    def _evaluate_condition(condition: str, current: float, threshold: float) -> bool:
        """Evaluate whether an alert condition is met."""
        cond = condition.lower()
        if cond in ("above", "greater_than", ">"):
            return current >= threshold
        if cond in ("below", "less_than", "<"):
            return current <= threshold
        if cond in ("crosses_above",):
            return current >= threshold
        if cond in ("crosses_below",):
            return current <= threshold
        return False


# Singleton
alert_service = AlertService()
