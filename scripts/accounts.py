"""The people who have an account in this copy of UkeSync.

python scripts/accounts.py                       lists them
python scripts/accounts.py password 9876543210   gives a new password to someone who forgot theirs
"""

import secrets
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from sqlalchemy import delete  # noqa: E402

from backend.accounts import clean_phone, hash_password  # noqa: E402
from backend.db import Login, Session, User  # noqa: E402


def main(args: list[str]) -> int:
    with Session() as db:
        match args:
            case []:
                for u in db.query(User).order_by(User.id):
                    print(f"{u.id}  {u.name}  {u.phone or u.email}  since {u.created_at:%d %b %Y}")
            case ["password", phone]:
                user = db.query(User).filter(User.phone == clean_phone(phone)).first()
                if not user:
                    print("Nobody has that number.")
                    return 1
                password = secrets.token_urlsafe(9)
                user.password = hash_password(password)
                db.execute(delete(Login).where(Login.user_id == user.id))
                db.commit()
                print(f"The new password of {user.name} is {password}")
            case _:
                print(__doc__)
                return 1
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
