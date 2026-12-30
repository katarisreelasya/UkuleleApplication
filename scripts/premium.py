"""Turn Premium on for people who have paid. Look for the payment in your own bank or UPI app first.

python scripts/premium.py                     lists the payments people have sent in
python scripts/premium.py approve 123456789012   opens Premium for that payment
python scripts/premium.py remove 123456789012    takes it back, for a refund or a wrong number
python scripts/premium.py gift 9876543210     opens Premium for an account without a payment. An email works too.
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from backend.accounts import find_people  # noqa: E402
from backend.db import Premium, Session, User  # noqa: E402


def main(args: list[str]) -> int:
    with Session() as db:
        match args:
            case []:
                found = db.query(Premium).order_by(Premium.asked_at).all()
                for p in found:
                    owner = db.get(User, p.owner)
                    print(f"{p.reference}  {owner.name + ', ' + (owner.phone or owner.email or 'Google') if owner else 'the first account'}  {p.asked_at:%d %b %Y %H:%M} UTC  {'Premium is on' if p.approved else 'WAITING for you to check'}")
                if not found:
                    print("Nobody has sent in a payment yet.")
            case ["gift", who]:
                people = find_people(db, who)
                if not people:
                    print("Nobody has an account with that. scripts/accounts.py lists them all.")
                    return 1
                if len(people) > 1:
                    print("Two accounts have that email, an old one and a new one. Ask them for the old phone number, or to send in a payment number.")
                    return 1
                user = people[0]
                db.merge(Premium(reference=f"gift-{user.id}", approved=True, owner=user.id))
                print(f"Premium is on for {user.name}.")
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
