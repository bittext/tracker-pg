# syntax=docker/dockerfile:1.7
FROM python:3.11-slim

ENV PIP_DISABLE_PIP_VERSION_CHECK=1 \
    PIP_NO_CACHE_DIR=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates curl \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt /app/requirements.txt
RUN pip install --upgrade pip && pip install -r /app/requirements.txt

COPY mcp_client.py mcp_tool_utils.py sync_service.py oauth_service.py order_service.py quote_service.py banking_oauth_service.py banking_sync_service.py crypto_trading_service.py crypto_order_service.py crypto_mcp_order_service.py financials_service.py sec_filings_service.py realized_pnl_service.py pnl_trades_service.py ytd_check_service.py predict_markets_service.py app.py /app/

EXPOSE 8020
HEALTHCHECK --interval=30s --timeout=10s --start-period=15s --retries=3 \
    CMD curl -fsS http://127.0.0.1:8020/health | grep -q '"status"'

CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8020", "--workers", "1"]
