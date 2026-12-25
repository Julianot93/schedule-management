import os
import re
import sys
from pathlib import Path

user = os.environ["DOCKER_HUB_USER"]
ver = os.environ["BUILD_NUMBER"]


def bump(rel_path, image_name, enabled):
    if not enabled:
        return

    p = Path(rel_path)

    if not p.exists():
        print(f"WARN: {rel_path} not found", file=sys.stderr)
        return

    txt = p.read_text()

    pattern = r"(image:\s*)" + re.escape(user) + r"/" + re.escape(image_name) + r":([^\s]+)"
    replacement = r"\g<1>" + user + "/" + image_name + ":" + ver

    new_txt, n = re.subn(pattern, replacement, txt)

    if n == 0:
        raise SystemExit(
            f"Image field {user}/{image_name} not found in {rel_path}"
        )

    p.write_text(new_txt)
    print(f"UPDATED {rel_path} -> {ver}")


bump(
    "apps/schedconnect/rollout-api.yml",
    "schedconnect-api",
    os.environ.get("API_BUILT", "false") == "true",
)

bump(
    "apps/schedconnect/rollout-front.yml",
    "schedconnect-front",
    os.environ.get("FRONT_BUILT", "false") == "true",
)
