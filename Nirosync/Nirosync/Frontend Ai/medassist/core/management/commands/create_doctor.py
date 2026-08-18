import re
import secrets
import string

from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model


User = get_user_model()


def _slug_username(seed: str) -> str:
    seed = (seed or "").strip().lower()
    seed = seed.split("@")[0] if "@" in seed else seed
    seed = re.sub(r"[^a-z0-9_]+", "", seed)
    seed = seed[:24] or "doctor"
    return seed


def _unique_username(base: str) -> str:
    if not User.objects.filter(username=base).exists():
        return base
    for i in range(2, 10_000):
        cand = f"{base}{i}"
        if not User.objects.filter(username=cand).exists():
            return cand
    raise RuntimeError("Unable to find a unique username")


def _gen_password(length: int = 12) -> str:
    alphabet = string.ascii_letters + string.digits + "@#%_+-"
    return "".join(secrets.choice(alphabet) for _ in range(length))


class Command(BaseCommand):
    help = "Create (or update) a doctor user with role='doctor'."

    def add_arguments(self, parser):
        parser.add_argument("email", type=str, help="Doctor email address")
        parser.add_argument(
            "--username",
            type=str,
            default="",
            help="Optional username (letters/numbers/_ only recommended). If omitted, generated from email.",
        )
        parser.add_argument(
            "--password",
            type=str,
            default="",
            help="Optional password. If omitted, a temporary password is generated and printed.",
        )
        parser.add_argument(
            "--staff",
            action="store_true",
            help="Also set is_staff=True (needed to access Django admin).",
        )

    def handle(self, *args, **options):
        email = (options["email"] or "").strip()
        if not email or "@" not in email:
            self.stderr.write(self.style.ERROR("Please provide a valid email."))
            return

        username_opt = (options.get("username") or "").strip()
        password_opt = (options.get("password") or "").strip()
        make_staff = bool(options.get("staff"))

        user = User.objects.filter(email__iexact=email).first()
        created = False

        if not user:
            base = _slug_username(username_opt or email)
            username = _unique_username(base)
            password = password_opt or _gen_password()

            user = User.objects.create_user(
                username=username,
                email=email,
                password=password,
                role="doctor",
            )
            if make_staff:
                user.is_staff = True
                user.save(update_fields=["is_staff"])

            created = True
            self.stdout.write(self.style.SUCCESS("Doctor user created."))
            self.stdout.write(f"  email:    {email}")
            self.stdout.write(f"  username: {user.username}")
            self.stdout.write(f"  role:     {user.role}")
            self.stdout.write(f"  is_staff: {user.is_staff}")
            self.stdout.write("")
            if not password_opt:
                self.stdout.write(self.style.WARNING("Temporary password (save this now):"))
                self.stdout.write(f"  {password}")
            else:
                self.stdout.write(self.style.SUCCESS("Password set from --password."))
            return

        # Update existing user
        changed_fields = []
        if getattr(user, "role", None) != "doctor":
            user.role = "doctor"
            changed_fields.append("role")
        if user.email.lower() != email.lower():
            user.email = email
            changed_fields.append("email")
        if make_staff and not user.is_staff:
            user.is_staff = True
            changed_fields.append("is_staff")
        if password_opt:
            user.set_password(password_opt)
            changed_fields.append("password")

        if changed_fields:
            user.save(update_fields=[f for f in changed_fields if f != "password"])
            if "password" in changed_fields:
                user.save()
            self.stdout.write(self.style.SUCCESS("Doctor user updated."))
        else:
            self.stdout.write(self.style.SUCCESS("Doctor user already correct."))

        self.stdout.write(f"  email:    {user.email}")
        self.stdout.write(f"  username: {user.username}")
        self.stdout.write(f"  role:     {user.role}")
        self.stdout.write(f"  is_staff: {user.is_staff}")
