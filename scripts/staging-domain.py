"""Provision only the staging hostname. Print public DNS instructions, never credentials."""
import json
import os
import time
import urllib.error
import urllib.request

domain = "staging.mission15.wiztch.com"
root = "https://firebasehosting.googleapis.com/v1beta1/projects/51555941406/sites/mission15-staging/customDomains"


def request(url, body=None):
    req = urllib.request.Request(url, data=body, headers={
        "Content-Type": "application/json",
        "Authorization": "Bearer " + os.environ["HOSTING_TOKEN"]
    })
    with urllib.request.urlopen(req, timeout=20) as reply:
        return json.load(reply)


try:
    request(root + "/" + domain)
except urllib.error.HTTPError as exc:
    if exc.code != 404:
        raise
    request(root + "?customDomainId=" + domain, b"{}")

for attempt in range(10):
    try:
        item = request(root + "/" + domain)
    except urllib.error.HTTPError as exc:
        if exc.code != 404:
            raise
    else:
        desired = item.get("requiredDnsUpdates", {}).get("desired", [])
        if desired or item.get("hostState") == "HOST_ACTIVE":
            print("Hosting state",item.get("hostState"),item.get("ownershipState"))
            for group in desired:
                for entry in group.get("records", []):
                    print("DNS", json.dumps(entry))
            break
    time.sleep(5)
else:
    raise RuntimeError("Check Firebase Hosting for pending DNS instructions")
