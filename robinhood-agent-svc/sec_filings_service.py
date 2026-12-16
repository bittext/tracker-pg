"""Robinhood MCP SEC filings — index, TOC/section text, and tagged facts."""

from __future__ import annotations

import logging
from typing import Any

LOGGER = logging.getLogger(__name__)

INDEX_TOOL = "get_sec_filing_index"
FILING_TOOL = "get_sec_filing"
FACTS_TOOL = "get_sec_filing_facts"
DEFAULT_FORMS = ["10-K", "10-Q", "8-K"]


def _str(value: Any) -> str | None:
    if value is None:
        return None
    text = str(value).strip()
    if not text or text.lower() == "null":
        return None
    return text


def _bool(value: Any) -> bool:
    if isinstance(value, bool):
        return value
    if value is None:
        return False
    return str(value).strip().lower() in {"1", "true", "yes"}


def _normalize_filing(row: dict[str, Any]) -> dict[str, Any] | None:
    filing_id = _str(row.get("filing_id") or row.get("id"))
    if not filing_id:
        return None
    return {
        "filing_id": filing_id,
        "form_type": _str(row.get("form_type") or row.get("formType")) or "",
        "description": _str(row.get("description")) or "",
        "date_filed": _str(row.get("date_filed") or row.get("filed_at") or row.get("date")) or "",
        "has_content": _bool(row.get("has_content") or row.get("hasContent")),
        "cik": _str(row.get("cik")) or "",
        "accession_number": _str(row.get("accession_number") or row.get("accessionNumber")) or "",
    }


def _filings_from_payload(payload: Any) -> tuple[list[dict[str, Any]], str | None, list[str]]:
    warnings: list[str] = []
    if not isinstance(payload, dict):
        return [], None, ["SEC filing index returned an unexpected payload"]
    if payload.get("error"):
        return [], None, [str(payload.get("error"))]
    data = payload.get("data") if isinstance(payload.get("data"), dict) else payload
    if not isinstance(data, dict):
        return [], None, ["SEC filing index returned no data"]
    rows = data.get("filings")
    if not isinstance(rows, list):
        rows = []
    filings = []
    for row in rows:
        if isinstance(row, dict):
            normalized = _normalize_filing(row)
            if normalized is not None:
                filings.append(normalized)
    cursor = _str(data.get("next") or data.get("next_cursor") or data.get("cursor"))
    return filings, cursor, warnings


def run_sec_filing_index(
    access_token: str,
    symbol: str,
    *,
    form_types: list[str] | None = None,
    since: str | None = None,
    until: str | None = None,
    cursor: str | None = None,
) -> dict[str, Any]:
    ticker = (symbol or "").strip().upper()
    if not ticker:
        return {"symbol": "", "filings": [], "next": None, "warnings": ["symbol required"]}

    forms = [f.strip().upper() for f in (form_types or DEFAULT_FORMS) if f and str(f).strip()]
    if not forms:
        forms = list(DEFAULT_FORMS)

    warnings: list[str] = []
    filings: list[dict[str, Any]] = []
    next_cursor: str | None = None
    from mcp_client import RobinhoodMcpClient
    from mcp_tool_utils import list_tool_names, parse_tool_payload

    client = RobinhoodMcpClient(access_token=access_token)
    try:
        client.initialize()
        tool_names = list_tool_names(client.list_tools())
        if INDEX_TOOL not in tool_names:
            warnings.append("get_sec_filing_index unavailable")
        else:
            args: dict[str, Any] = {"symbol": ticker, "form_type": forms}
            if since:
                args["since"] = since
            if until:
                args["until"] = until
            if cursor:
                args["cursor"] = cursor
            raw = client.call_tool(INDEX_TOOL, args)
            filings, next_cursor, extra = _filings_from_payload(parse_tool_payload(raw))
            warnings.extend(extra)
    except Exception as exc:  # noqa: BLE001
        LOGGER.warning("get_sec_filing_index failed for %s: %s", ticker, exc)
        warnings.append(f"get_sec_filing_index failed for {ticker}: {exc}")
    finally:
        try:
            client.close_session()
        except Exception:  # noqa: BLE001
            pass

    return {
        "symbol": ticker,
        "filings": filings,
        "next": next_cursor,
        "warnings": warnings,
    }


def run_sec_filing(access_token: str, filing_id: str, *, section: str | None = None) -> dict[str, Any]:
    fid = (filing_id or "").strip()
    if not fid:
        return {"filing_id": "", "sections": [], "text": None, "warnings": ["filing_id required"]}

    warnings: list[str] = []
    sections: list[dict[str, Any]] = []
    text: str | None = None
    from mcp_client import RobinhoodMcpClient
    from mcp_tool_utils import list_tool_names, parse_tool_payload

    client = RobinhoodMcpClient(access_token=access_token)
    try:
        client.initialize()
        tool_names = list_tool_names(client.list_tools())
        if FILING_TOOL not in tool_names:
            warnings.append("get_sec_filing unavailable")
        else:
            args: dict[str, Any] = {"filing_id": fid}
            if section:
                args["section"] = section
            raw = client.call_tool(FILING_TOOL, args)
            payload = parse_tool_payload(raw)
            if isinstance(payload, dict) and payload.get("error"):
                warnings.append(str(payload.get("error")))
            else:
                data = payload.get("data") if isinstance(payload, dict) and isinstance(payload.get("data"), dict) else payload
                if isinstance(data, dict):
                    text = _str(data.get("text") or data.get("content") or data.get("markdown"))
                    toc = data.get("sections") or data.get("table_of_contents") or data.get("toc")
                    if isinstance(toc, list):
                        for row in toc:
                            if not isinstance(row, dict):
                                continue
                            sid = _str(row.get("id") or row.get("section") or row.get("section_id"))
                            title = _str(row.get("title") or row.get("name") or row.get("label")) or ""
                            if sid:
                                sections.append({"id": sid, "title": title})
    except Exception as exc:  # noqa: BLE001
        LOGGER.warning("get_sec_filing failed for %s: %s", fid, exc)
        warnings.append(f"get_sec_filing failed: {exc}")
    finally:
        try:
            client.close_session()
        except Exception:  # noqa: BLE001
            pass

    return {
        "filing_id": fid,
        "section": section,
        "sections": sections,
        "text": text,
        "warnings": warnings,
    }
