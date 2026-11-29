"""Update digital donations and total funds raised for the toy drive."""

import argparse
import json
import re
from datetime import date
from pathlib import Path


PAGE = Path(__file__).resolve().parents[1] / "public/toydrive/index.html"
START = "<!-- paypal-total:start -->"
END = "<!-- paypal-total:end -->"


def confirmed_total(ledger):
    if ledger.get("campaign") != "GC-TOYS-2026" or not isinstance(ledger.get("payments"), list):
        raise ValueError("Expected a 2026 toy-drive ledger with a payments list.")
    amounts = {}
    for payment in ledger["payments"]:
        identifier = payment["id"].strip().upper()
        gross = payment["grossCents"]
        refunded = payment["refundedCents"]
        if not identifier or type(gross) is not int or type(refunded) is not int:
            raise ValueError("Each payment needs an ID and integer USD cent amounts.")
        if not 0 <= refunded <= gross or gross == 0:
            raise ValueError("Invalid donation or cumulative refund amount.")
        if identifier in amounts and amounts[identifier] != (gross, refunded):
            raise ValueError("Duplicate payment with conflicting amounts; reconcile the receipts.")
        amounts[identifier] = (gross, refunded)
    return sum(gross - refunded for gross, refunded in amounts.values())


def format_usd(cents):
    dollars, pennies = divmod(cents, 100)
    return f"${dollars:,}.{pennies:02d}"


def render_total(html, cents, updated):
    if html.count(START) != 1 or html.count(END) != 1:
        raise ValueError("The donation tracker markers are missing or duplicated.")
    if 'id="total-raised"' in html or 'id="cash-donations"' in html:
        cash = re.findall(r'id="cash-donations">\$([\d,]+)\.(\d{2})</dd>', html)
        if len(cash) != 1 or html.count('id="total-raised"') != 1:
            raise ValueError("Expected one cash amount and one combined toy-drive total.")
        dollars, pennies = cash[0]
        cash_cents = int(dollars.replace(",", "")) * 100 + int(pennies)
        html, replacements = re.subn(
            r'(?<=id="total-raised">)\$[\d,]+\.\d{2}(?=</p>)',
            format_usd(cash_cents + cents), html,
        )
        if replacements != 1:
            raise ValueError("The combined toy-drive total could not be updated.")
    before, body = html.split(START)
    current, after = body.split(END)
    amount = f'<p class="donation-total">{format_usd(cents)}</p>'
    if amount in current:
        return html
    label = f"{updated:%B} {updated.day}, {updated.year}"
    timestamp = f'<p>Total updated <time datetime="{updated.isoformat()}">{label}</time></p>'
    return before + START + f"\n                {amount}\n                {timestamp}\n                " + END + after


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("ledger", type=Path, help="Private JSON outside the public repository")
    parser.add_argument("--date", required=True, type=date.fromisoformat, help="Pacific date, YYYY-MM-DD")
    parser.add_argument("--other-digital-cents", type=int,
                        help="Confirmed net digital gifts outside PayPal, in USD cents. Exclude cash.")
    args = parser.parse_args()
    if args.ledger.resolve().is_relative_to(PAGE.parents[2]):
        parser.error("Keep the private ledger outside the public repository.")
    cents = confirmed_total(json.loads(args.ledger.read_text(encoding="utf-8-sig")))
    with PAGE.open(encoding="utf-8", newline="") as src:
        original = src.read()
    if args.other_digital_cents is None and 'id="total-raised"' in original:
        parser.error("Supply --other-digital-cents for this multi-source tracker.")
    if args.other_digital_cents is not None:
        if args.other_digital_cents < 0:
            parser.error("Other digital gifts must total zero cents or more.")
        cents += args.other_digital_cents
    newline = "\r\n" if "\r\n" in original else "\n"
    updated = render_total(original.replace("\r\n", "\n"), cents, args.date).replace("\n", newline)
    if updated != original:
        PAGE.write_bytes(updated.encode("utf-8"))
