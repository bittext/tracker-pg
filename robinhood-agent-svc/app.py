"""
Robinhood Agentic Trading sidecar for tracker-pg.

Endpoints
---------
- GET  /health
- POST /v1/sync           → {access_token, sync_default?, sync_all?}
- POST /v1/refresh-token  → {refresh_token, client_id?}
- POST /v1/review-order   → {access_token, symbol, side, type, ...}
- POST /v1/place-order    → {access_token, symbol, side, type, ...}
- POST /v1/review-crypto-order → MCP preview_crypto_order (Agentic crypto account)
- POST /v1/place-crypto-order  → MCP place_crypto_order (Agentic crypto account)
- POST /v1/quotes         → {access_token, symbols?, option_instrument_ids?}
- POST /v1/financials     → {access_token, symbol, limit?}
- POST /v1/sec-filing-index → {access_token, symbol, form_types?, since?, until?, cursor?}
- POST /v1/sec-filing       → {access_token, filing_id, section?}
- POST /v1/realized-pnl   → {access_token, start_date, end_date, suffixes?}
- POST /v1/pnl-trades     → {access_token, year, suffixes?} per-closing-trade realized P&L (ledger)
- POST /v1/ytd-check      → {access_token, year, as_of?} Individual ••••3370 broker YTD
- POST /v1/predict-markets → {access_token} Robinhood Predict event-contract closes
- POST /v1/banking/sync   → {access_token, transaction_limit?}
- POST /v1/banking/refresh-token → {refresh_token, client_id?}
- POST /v1/crypto/sync     → {api_key, private_key_base64}
- POST /v1/crypto/place-order → {api_key, private_key_base64, account_number, symbol, side, ...}
"""

from __future__ import annotations

import logging
from typing import Any, Callable

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

from oauth_service import refresh_access_token
from banking_oauth_service import refresh_banking_access_token
from banking_sync_service import run_banking_sync
from order_service import run_place, run_review
from quote_service import run_quotes
from sync_service import run_sync
from crypto_trading_service import run_crypto_sync
from crypto_order_service import run_crypto_place_order
from crypto_mcp_order_service import run_crypto_mcp_place, run_crypto_mcp_review

try:
    from financials_service import run_financials as _run_financials
except ImportError:
    _run_financials = None

try:
    from sec_filings_service import run_sec_filing as _run_sec_filing
    from sec_filings_service import run_sec_filing_index as _run_sec_filing_index
except ImportError:
    _run_sec_filing = None
    _run_sec_filing_index = None

try:
    from realized_pnl_service import run_realized_pnl as _run_realized_pnl
except ImportError:
    _run_realized_pnl = None

try:
    from pnl_trades_service import run_pnl_trades as _run_pnl_trades
except ImportError:
    _run_pnl_trades = None

try:
    from ytd_check_service import run_ytd_check as _run_ytd_check
except ImportError:
    _run_ytd_check = None

try:
    from predict_markets_service import run_predict_markets as _run_predict_markets
except ImportError:
    _run_predict_markets = None

run_financials: Callable[..., dict[str, Any]] | None = _run_financials
run_sec_filing_index: Callable[..., dict[str, Any]] | None = _run_sec_filing_index
run_sec_filing: Callable[..., dict[str, Any]] | None = _run_sec_filing
run_realized_pnl: Callable[..., dict[str, Any]] | None = _run_realized_pnl
run_pnl_trades: Callable[..., dict[str, Any]] | None = _run_pnl_trades
run_ytd_check: Callable[..., dict[str, Any]] | None = _run_ytd_check
run_predict_markets: Callable[..., dict[str, Any]] | None = _run_predict_markets

LOGGER = logging.getLogger("robinhood-agent-svc")
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s :: %(message)s")
if run_financials is None:
    LOGGER.error("financials_service missing; /v1/financials disabled, other endpoints stay up")
if run_sec_filing_index is None or run_sec_filing is None:
    LOGGER.error("sec_filings_service missing; /v1/sec-filing* disabled, other endpoints stay up")
if run_realized_pnl is None:
    LOGGER.error("realized_pnl_service missing; /v1/realized-pnl disabled, other endpoints stay up")
if run_pnl_trades is None:
    LOGGER.error("pnl_trades_service missing; /v1/pnl-trades disabled, other endpoints stay up")
if run_ytd_check is None:
    LOGGER.error("ytd_check_service missing; /v1/ytd-check disabled, other endpoints stay up")
if run_predict_markets is None:
    LOGGER.error("predict_markets_service missing; /v1/predict-markets disabled, other endpoints stay up")

app = FastAPI(title="robinhood-agent-svc", version="2.0.0")


class SyncRequest(BaseModel):
    access_token: str = Field(min_length=10)
    sync_default: bool = True
    sync_all: bool = True


class RefreshTokenRequest(BaseModel):
    refresh_token: str = Field(min_length=10)
    client_id: str | None = None


class OrderRequest(BaseModel):
    access_token: str = Field(min_length=10)
    account_number: str | None = None
    symbol: str = Field(min_length=1)
    side: str = Field(min_length=2)
    type: str = Field(default="market")
    quantity: str | float | int | None = None
    amount: str | float | int | None = None
    dollar_amount: str | float | int | None = None
    limit_price: str | float | int | None = None
    time_in_force: str | None = None
    sell_all: bool = False
    ref_id: str | None = None


class QuotesRequest(BaseModel):
    access_token: str = Field(min_length=10)
    symbols: list[str] = Field(default_factory=list)
    option_instrument_ids: list[str] = Field(default_factory=list)


class FinancialsRequest(BaseModel):
    access_token: str = Field(min_length=10)
    symbol: str = Field(min_length=1)
    limit: int = Field(default=12, ge=1, le=40)


class SecFilingIndexRequest(BaseModel):
    access_token: str = Field(min_length=10)
    symbol: str = Field(min_length=1)
    form_types: list[str] | None = None
    since: str | None = None
    until: str | None = None
    cursor: str | None = None


class SecFilingRequest(BaseModel):
    access_token: str = Field(min_length=10)
    filing_id: str = Field(min_length=1)
    section: str | None = None


class RealizedPnlRequest(BaseModel):
    access_token: str = Field(min_length=10)
    start_date: str = Field(min_length=10, max_length=10)
    end_date: str = Field(min_length=10, max_length=10)
    suffixes: list[str] | None = None


class PnlTradesRequest(BaseModel):
    access_token: str = Field(min_length=10)
    year: int = Field(ge=2000, le=2100)
    suffixes: list[str] | None = None


class YtdCheckRequest(BaseModel):
    access_token: str = Field(min_length=10)
    year: int = Field(ge=2000, le=2100)
    as_of: str | None = None


class PredictMarketsRequest(BaseModel):
    access_token: str = Field(min_length=10)


class BankingSyncRequest(BaseModel):
    access_token: str = Field(min_length=10)
    transaction_limit: int = Field(default=20, ge=1, le=50)


class BankingRefreshTokenRequest(BaseModel):
    refresh_token: str = Field(min_length=10)
    client_id: str | None = None


class CryptoSyncRequest(BaseModel):
    api_key: str = Field(min_length=8)
    private_key_base64: str = Field(min_length=16)


class CryptoPlaceOrderRequest(BaseModel):
    api_key: str = Field(min_length=8)
    private_key_base64: str = Field(min_length=16)
    account_number: str = Field(min_length=4)
    symbol: str = Field(min_length=2)
    side: str = Field(min_length=3)
    asset_quantity: str | None = None
    quote_amount: str | None = None
    client_order_id: str | None = None


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "service": "robinhood-agent-svc", "phase": "2"}


@app.post("/v1/sync")
def sync(body: SyncRequest) -> dict:
    try:
        return run_sync(body.access_token, sync_default=body.sync_default, sync_all=body.sync_all)
    except PermissionError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    except Exception as exc:  # noqa: BLE001
        LOGGER.exception("sync failed")
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@app.post("/v1/refresh-token")
def refresh_token(body: RefreshTokenRequest) -> dict[str, Any]:
    try:
        tokens = refresh_access_token(body.refresh_token, client_id=body.client_id)
        return {"ok": True, **tokens}
    except PermissionError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc
    except Exception as exc:  # noqa: BLE001
        LOGGER.exception("refresh failed")
        raise HTTPException(status_code=502, detail=str(exc)) from exc


def _order_body(body: OrderRequest) -> dict[str, Any]:
    return body.model_dump(exclude={"access_token"}, exclude_none=True)


@app.post("/v1/crypto/sync")
def crypto_sync(body: CryptoSyncRequest) -> dict:
    try:
        return run_crypto_sync(body.api_key, body.private_key_base64)
    except PermissionError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    except Exception as exc:  # noqa: BLE001
        LOGGER.exception("crypto sync failed")
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@app.post("/v1/crypto/place-order")
def crypto_place_order(body: CryptoPlaceOrderRequest) -> dict:
    try:
        return run_crypto_place_order(
            body.api_key,
            body.private_key_base64,
            body.account_number,
            body.symbol,
            body.side,
            asset_quantity=body.asset_quantity,
            quote_amount=body.quote_amount,
            client_order_id=body.client_order_id,
        )
    except PermissionError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    except Exception as exc:  # noqa: BLE001
        LOGGER.exception("crypto place-order failed")
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@app.post("/v1/banking/sync")
def banking_sync(body: BankingSyncRequest) -> dict:
    try:
        return run_banking_sync(body.access_token, transaction_limit=body.transaction_limit)
    except PermissionError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    except Exception as exc:  # noqa: BLE001
        LOGGER.exception("banking sync failed")
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@app.post("/v1/banking/refresh-token")
def banking_refresh_token(body: BankingRefreshTokenRequest) -> dict[str, Any]:
    try:
        tokens = refresh_banking_access_token(body.refresh_token, client_id=body.client_id)
        return {"ok": True, **tokens}
    except PermissionError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc
    except Exception as exc:  # noqa: BLE001
        LOGGER.exception("banking refresh failed")
        raise HTTPException(status_code=502, detail=str(exc)) from exc


@app.post("/v1/financials")
def financials(body: FinancialsRequest) -> dict[str, Any]:
    if run_financials is None:
        raise HTTPException(status_code=503, detail="financials_service is not installed in this image")
    try:
        return run_financials(body.access_token, body.symbol, limit=body.limit)
    except PermissionError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    except Exception as exc:  # noqa: BLE001
        LOGGER.exception("financials failed")
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@app.post("/v1/sec-filing-index")
def sec_filing_index(body: SecFilingIndexRequest) -> dict[str, Any]:
    if run_sec_filing_index is None:
        raise HTTPException(status_code=503, detail="sec_filings_service is not installed in this image")
    try:
        return run_sec_filing_index(
            body.access_token,
            body.symbol,
            form_types=body.form_types,
            since=body.since,
            until=body.until,
            cursor=body.cursor,
        )
    except PermissionError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    except Exception as exc:  # noqa: BLE001
        LOGGER.exception("sec-filing-index failed")
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@app.post("/v1/sec-filing")
def sec_filing(body: SecFilingRequest) -> dict[str, Any]:
    if run_sec_filing is None:
        raise HTTPException(status_code=503, detail="sec_filings_service is not installed in this image")
    try:
        return run_sec_filing(body.access_token, body.filing_id, section=body.section)
    except PermissionError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    except Exception as exc:  # noqa: BLE001
        LOGGER.exception("sec-filing failed")
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@app.post("/v1/realized-pnl")
def realized_pnl(body: RealizedPnlRequest) -> dict[str, Any]:
    if run_realized_pnl is None:
        raise HTTPException(status_code=503, detail="realized_pnl_service is not installed in this image")
    try:
        return run_realized_pnl(
            body.access_token,
            body.start_date,
            body.end_date,
            body.suffixes,
        )
    except PermissionError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    except Exception as exc:  # noqa: BLE001
        LOGGER.exception("realized-pnl failed")
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@app.post("/v1/pnl-trades")
def pnl_trades(body: PnlTradesRequest) -> dict[str, Any]:
    if run_pnl_trades is None:
        raise HTTPException(status_code=503, detail="pnl_trades_service is not installed in this image")
    try:
        return run_pnl_trades(body.access_token, body.year, body.suffixes)
    except PermissionError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    except Exception as exc:  # noqa: BLE001
        LOGGER.exception("pnl-trades failed")
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@app.post("/v1/ytd-check")
def ytd_check(body: YtdCheckRequest) -> dict[str, Any]:
    if run_ytd_check is None:
        raise HTTPException(status_code=503, detail="ytd_check_service is not installed in this image")
    try:
        return run_ytd_check(body.access_token, body.year, body.as_of)
    except PermissionError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    except Exception as exc:  # noqa: BLE001
        LOGGER.exception("ytd-check failed")
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@app.post("/v1/predict-markets")
def predict_markets(body: PredictMarketsRequest) -> dict[str, Any]:
    if run_predict_markets is None:
        raise HTTPException(status_code=503, detail="predict_markets_service is not installed in this image")
    try:
        return run_predict_markets(body.access_token)
    except PermissionError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    except Exception as exc:  # noqa: BLE001
        LOGGER.exception("predict-markets failed")
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@app.post("/v1/quotes")
def quotes(body: QuotesRequest) -> dict[str, Any]:
    try:
        return run_quotes(
            body.access_token,
            symbols=body.symbols,
            option_instrument_ids=body.option_instrument_ids,
        )
    except PermissionError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    except Exception as exc:  # noqa: BLE001
        LOGGER.exception("quotes failed")
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@app.post("/v1/review-crypto-order")
def review_crypto_order(body: OrderRequest) -> dict:
    try:
        return run_crypto_mcp_review(body.access_token, _order_body(body))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except PermissionError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    except Exception as exc:  # noqa: BLE001
        LOGGER.exception("review-crypto-order failed")
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@app.post("/v1/place-crypto-order")
def place_crypto_mcp_order(body: OrderRequest) -> dict:
    try:
        return run_crypto_mcp_place(body.access_token, _order_body(body))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except PermissionError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    except Exception as exc:  # noqa: BLE001
        LOGGER.exception("place-crypto-order failed")
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@app.post("/v1/review-order")
def review_order(body: OrderRequest) -> dict:
    try:
        return run_review(body.access_token, _order_body(body))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except PermissionError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    except Exception as exc:  # noqa: BLE001
        LOGGER.exception("review-order failed")
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@app.post("/v1/place-order")
def place_order(body: OrderRequest) -> dict:
    try:
        return run_place(body.access_token, _order_body(body))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except PermissionError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    except Exception as exc:  # noqa: BLE001
        LOGGER.exception("place-order failed")
        raise HTTPException(status_code=500, detail=str(exc)) from exc
