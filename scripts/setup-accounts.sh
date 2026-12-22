#!/usr/bin/env bash
# Run only as the staging owner, from a reviewed checkout in Cloud Shell.
set -euo pipefail
cd "$(dirname "$0")/.."
project=mission15-staging
region=us-central1
[[ "$(gcloud projects describe "$project" --format='value(projectNumber)')" == 51555941406 ]] ||
  { echo "Project mismatch"; exit 1; }
gcloud services enable firestore.googleapis.com firebaserules.googleapis.com --project="$project"
dbs=$(gcloud firestore databases list --project="$project" --format='value(name)')
if [[ -z "$dbs" ]]; then
  gcloud firestore databases create --project="$project" --database='(default)' \
    --location="$region" --type=firestore-native --edition=standard
fi
actual=$(gcloud firestore databases describe --project="$project" --database='(default)' --format='value(locationId)')
[[ "$actual" == "$region" ]] || { echo "Existing database region differs. Stopping."; exit 1; }

# Publish only the reviewed rules. Never replace a different ruleset.
python3 - <<'PY'
import json, subprocess, urllib.request, urllib.error, pathlib
root="projects/mission15-staging"
release=root+"/releases/cloud.firestore"
token=subprocess.check_output(["gcloud","auth","print-access-token"],text=True).strip()
def api(path, payload=None):
    req=urllib.request.Request("https://firebaserules.googleapis.com/v1/"+path,
        headers={"Authorization":"Bearer "+token,"Content-Type":"application/json"},
        data=None if payload is None else json.dumps(payload).encode())
    with urllib.request.urlopen(req,timeout=40) as res:
        return json.load(res)
source=pathlib.Path("firestore.rules").read_text()
try:
    current=api(release)
except urllib.error.HTTPError as err:
    if err.code!=404:
        raise
    rules=api(root+"/rulesets",{"source":{"files":[{"name":"firestore.rules","content":source}]}})
    api(root+"/releases",{"name":release,"rulesetName":rules["name"]})
files=api(api(release)["rulesetName"])["source"]["files"]
if len(files)!=1 or files[0]["content"].strip()!=source.strip():
    raise SystemExit("Existing rules differ. Stopped without replacing them.")
print("Staging database and owner-only rules verified.")
PY
