"""Turn Premium on for people who have paid. Look for the payment in your own bank or UPI app first.

python scripts/premium.py                     lists the payments people have sent in
python scripts/premium.py approve 123456789012   opens Premium for that payment
python scripts/premium.py remove 123456789012    takes it back, for a refund or a wrong number
python scripts/premium.py gift                opens Premium without a payment, for your own copy
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from backend.db import Premium, Session  # noqa: E402

GIFT = "gift"


def main(args: list[str]) -> int:
    with Session() as db:
        match args:
            case []:
                found = db.query(Premium).order_by(Premium.asked_at).all()
                for p in found:
                    print(f"{p.reference}  {p.asked_at:%d %b %Y %H:%M} UTC  {'Premium is on' if p.approved else 'WAITING for you to check'}")
                if not found:
                    print("Nobody has sent in a payment yet.")
            case ["gift"]:
                db.merge(Premium(reference=GIFT, approved=True))
                print("Premium is on.")
            case ["approve" | "remove" as what, reference]:
                payment = db.get(Premium, reference)
                if not payment:
                    print("There is no payment with that number. Run this without anything after it to see them all.")
                    return 1
                if what == "approve":
                    payment.approved = True
                    print("Premium is on.")
                else:
                    db.delete(payment)
                    print("Removed.")
            case _:
                print(__doc__)
                return 1
        db.commit()
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
