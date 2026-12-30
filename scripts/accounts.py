"""The people who have an account in this copy of UkeSync.

python scripts/accounts.py                       lists them
python scripts/accounts.py password 9876543210   gives a new password to an old account. Everyone else
                                                 has "Forgot your password?" on the login page.
python scripts/accounts.py move 1 name@example.com
                                                 lets that Google or email login open old account 1, with
                                                 its songs, coins and Premium. Sign in with it once first.
"""

import secrets
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from sqlalchemy import delete  # noqa: E402

from backend.accounts import find_people, hash_password  # noqa: E402
from backend.db import Login, Premium, Progress, Session, Song, User  # noqa: E402


def main(args: list[str]) -> int:
    with Session() as db:
        match args:
            case []:
                for u in db.query(User).order_by(User.id):
                    print(f"{u.id}  {u.name}  {', '.join(filter(None, (u.phone, u.email)))}{'  old password' if u.password else ''}  since {u.created_at:%d %b %Y}")
            case ["password", who]:
                user = next((u for u in find_people(db, who) if u.password), None)
                if not user:
                    print("No old account has that. On the login page, \"Forgot your password?\" sends an email to everyone else.")
                    return 1
                password = secrets.token_urlsafe(9)
                user.password = hash_password(password)
                db.execute(delete(Login).where(Login.user_id == user.id))
                db.commit()
                print(f"The new password of {user.name} is {password}")
            case ["move", number, email]:
                old = db.get(User, int(number)) if number.isdigit() else None
                new = [u for u in find_people(db, email) if u.firebase]
                if not old or not old.password:
                    print("There is no old account with that number. Run this without anything after it to see them all.")
                    return 1
                if len(new) != 1:
                    print("Sign in to UkeSync with that Google account or email once, then run this again.")
                    return 1
                new = new[0]
                if db.query(Song).filter(Song.owner == new.id).first() or db.query(Premium).filter(Premium.owner == new.id).first():
                    print("That login has songs or a payment of its own, so nothing was moved.")
                    return 1
                firebase, address = new.firebase, new.email
                db.execute(delete(Login).where(Login.user_id.in_([old.id, new.id])))
                db.execute(delete(Progress).where(Progress.id == new.id))
                db.flush()
                db.delete(new)
                db.flush()  # the login can belong to one account only
                old.firebase, old.email, old.password = firebase, address, None
                db.commit()
                print(f"{address} now opens the account of {old.name}. Sign in again to see it.")
            case _:
                print(__doc__)
                return 1
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
