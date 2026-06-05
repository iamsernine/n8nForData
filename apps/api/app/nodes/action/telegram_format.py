"""Format metrics artifacts as Telegram messages."""

from __future__ import annotations

import html


def _cell(value: object) -> str:
    if value is None:
        return "—"
    if isinstance(value, float):
        return f"{value:.4f}".rstrip("0").rstrip(".")
    return str(value)


def _table_body(columns: list, rows: list[dict]) -> tuple[str, str]:
    widths = [len(str(c)) for c in columns]
    str_rows: list[list[str]] = []
    for row in rows:
        cells = [_cell(row.get(col)) for col in columns]
        str_rows.append(cells)
        for i, cell in enumerate(cells):
            widths[i] = max(widths[i], len(cell))

    def fmt_row(values: list[str]) -> str:
        return " | ".join(v.ljust(widths[i]) for i, v in enumerate(values))

    lines = [fmt_row([str(c) for c in columns]), fmt_row(["-" * w for w in widths])]
    lines.extend(fmt_row(r) for r in str_rows)
    body = "\n".join(lines)
    return body, body


def format_metrics_telegram_message(data: dict, title: str = "Comparison Table") -> str:
    """Build an HTML message suitable for Telegram parse_mode=HTML."""
    html_msg, _ = format_metrics_telegram_messages(data, title=title)
    return html_msg


def format_metrics_telegram_messages(
    data: dict, title: str = "Comparison Table"
) -> tuple[str, str]:
    """Return (html_message, plain_message)."""
    if data.get("kind") == "metrics_table":
        columns = data.get("columns") or []
        rows = data.get("rows") or []
        if not columns or not rows:
            raise ValueError("Comparison table is empty.")

        body, plain_body = _table_body(columns, rows)
        family = data.get("metric_family", "")
        subtitle = f" ({family})" if family else ""
        heading = f"{title}{subtitle}"
        html_msg = f"<b>{html.escape(heading)}</b>\n<pre>{html.escape(body)}</pre>"
        plain_msg = f"{heading}\n\n{plain_body}"
        return html_msg, plain_msg

    if data.get("kind") == "metric":
        name = str(data.get("metric_name") or "Metric")
        algo = str(data.get("algorithm") or "")
        value = data.get("value")
        label = f"{algo} — {name}" if algo else name
        val = _cell(value)
        html_msg = f"<b>{html.escape(title)}</b>\n{html.escape(label)}: <code>{html.escape(val)}</code>"
        plain_msg = f"{title}\n{label}: {val}"
        return html_msg, plain_msg

    raise ValueError("Connect Comparison Table (or a metric node) to Telegram Send.")
