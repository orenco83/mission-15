"""Staging only. No document reads, user administration, IAM or production calls."""
import hashlib
import json
import os
from pathlib import Path
import time
from urllib.error import HTTPError
from urllib.request import Request, urlopen

PROJECT = "projects/mission15-staging"
DATABASES = "https://firestore.googleapis.com/v1/" + PROJECT + "/databases"
RULES = "https://firebaserules.googleapis.com/v1/"
RELEASE = PROJECT + "/releases/cloud.firestore"
CONFIG = "https://identitytoolkit.googleapis.com/v2/" + PROJECT + "/config"
SOURCE = (Path(__file__).resolve().parents[1] / "firestore.rules").read_text()
# For a reviewed update, pin the exact previous deployed source here.
PREVIOUS = None


def request(url, payload=None, method=None):
    headers = {"Authorization": "Bearer " + os.environ["STAGING_ACCESS_TOKEN"],
               "Content-Type": "application/json"}
    body = None if payload is None else json.dumps(payload).encode()
    try:
        with urlopen(Request(url, data=body, headers=headers, method=method), timeout=30) as response:
            return json.load(response)
    except HTTPError as error:
        if error.code == 404 and payload is None and url == RULES + RELEASE:
            return None
        # Never log configuration bodies, tokens or user details.
        raise RuntimeError(f"{url} returned HTTP {error.code}") from None


def database(api):
    def inspect():
        response = api(DATABASES)
        if response.get("unreachable") or response.get("nextPageToken"):
            raise RuntimeError("Incomplete database list")
        items = response.get("databases", [])
        if not items:
            return False
        if len(items) != 1 or not items[0]["name"].endswith("/databases/(default)"):
            raise RuntimeError("Unexpected database inventory")
        db = items[0]
        if (db["locationId"], db["type"]) != ("us-central1", "FIRESTORE_NATIVE"):
            raise RuntimeError("Unexpected database location or mode")
        return True

    if not inspect():
        api(DATABASES + "?databaseId=(default)", {
            "locationId": "us-central1", "type": "FIRESTORE_NATIVE",
            "databaseEdition": "STANDARD"})
        for _ in range(36):
            if inspect():
                break
            time.sleep(5)
        else:
            raise RuntimeError("Database creation pending")
    print("Default Firestore database verified in us-central1")


def publish(api):
    def deployed():
        release = api(RULES + RELEASE)
        if release is None:
            return None
        files = api(RULES + release["rulesetName"])["source"]["files"]
        if len(files) != 1:
            raise RuntimeError("Unexpected rules layout")
        return files[0]["content"].strip()

    existing = deployed()
    if existing == SOURCE.strip():
        print("Owner-only rules already current")
        return
    if existing is not None and hashlib.sha256(existing.encode()).hexdigest() != PREVIOUS:
        raise RuntimeError("Existing rules differ. Review before replacing.")
    rules = api(RULES + PROJECT + "/rulesets", {
        "source": {"files": [{"name": "firestore.rules", "content": SOURCE}]}})
    body = {"name": RELEASE, "rulesetName": rules["name"]}
    if existing is None:
        api(RULES + PROJECT + "/releases", body)
    else:
        if deployed() != existing:
            raise RuntimeError("Rules changed during review")
        api(RULES + RELEASE, {"release": body, "updateMask": "rulesetName"}, "PATCH")
    if deployed() != SOURCE.strip():
        raise RuntimeError("Could not verify published rules")
    print("Owner-only rules published and verified")


def authentication(api):
    def email():
        return api(CONFIG).get("signIn", {}).get("email", {})
    current = email()
    if not current.get("enabled"):
        api(CONFIG + "?updateMask=signIn.email.enabled,signIn.email.passwordRequired",
            {"signIn": {"email": {"enabled": True, "passwordRequired": True}}}, "PATCH")
        current = email()
    if not current.get("enabled") or not current.get("passwordRequired"):
        raise RuntimeError("Review email provider settings in Firebase Console")
    print("Email/password enabled. Google provider consent is managed by the owner.")


def staging_domain(api):
    host = "staging.mission15.wiztch.com"
    current = api(CONFIG).get("authorizedDomains")
    if not isinstance(current, list) or "mission15-staging.web.app" not in current:
        raise RuntimeError("Expected staging domains missing")
    if host not in current:
        api(CONFIG + "?updateMask=authorizedDomains",
            {"authorizedDomains": current + [host]}, "PATCH")
    verified = api(CONFIG).get("authorizedDomains", [])
    if not set(current + [host]).issubset(verified):
        raise RuntimeError("Staging domain verification failed")
    print("Verified staging.mission15.wiztch.com and prior Auth domains")


if __name__ == "__main__":
    if os.environ.get("DOMAIN_ONLY") == "true":
        staging_domain(request)
    else:
        database(request)
        publish(request)
        authentication(request)
