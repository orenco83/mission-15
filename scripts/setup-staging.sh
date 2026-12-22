#!/usr/bin/env bash
# Run as the owner in Google Cloud Shell. No passwords, downloaded keys or billing.
set -euo pipefail
project=mission15-staging
number=51555941406
pool=m15-gh-staging
account=hosting-staging
email="$account@$project.iam.gserviceaccount.com"
issuer=https://token.actions.githubusercontent.com
repo=orenco83/mission-15
workflow="$repo/.github/workflows/staging.yml@refs/heads/staging"

actual=$(gcloud projects describe "$project" --format='value(projectNumber)')
if [[ "$actual" != "$number" ]]; then
  echo "Project number mismatch. Stopping." >&2
  exit 1
fi
echo "Grant $repo staging workflow access to Firebase Hosting for $project only."
gcloud services enable iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com \
  firebasehosting.googleapis.com cloudresourcemanager.googleapis.com --project="$project"

# A new Firebase project might not have a default site yet.
python3 - "$project" "$number" <<'PY'
import json, subprocess, sys, urllib.error, urllib.request
project, number = sys.argv[1:]
headers = {"Authorization": "Bearer " + subprocess.check_output(
    ["gcloud", "auth", "print-access-token"], text=True).strip(),
    "Content-Type": "application/json"}
sites = "https://firebasehosting.googleapis.com/v1beta1/projects/" + number + "/sites"
try:
    with urllib.request.urlopen(urllib.request.Request(sites+"/"+project,headers=headers)) as r:
        site=json.load(r)
except urllib.error.HTTPError as error:
    if error.code != 404:
        raise
    request=urllib.request.Request(sites+"?siteId="+project,data=b"{}",headers=headers)
    with urllib.request.urlopen(request) as r:
        site=json.load(r)
if site["name"].split("/")[-1] != project or site["type"] != "DEFAULT_SITE":
    sys.exit("Check the project's default Hosting site before continuing.")
PY

iam=(gcloud iam workload-identity-pools)
scope=(--location=global --project="$project")
if ! "${iam[@]}" describe "$pool" "${scope[@]}" >/dev/null 2>&1; then
  "${iam[@]}" create "$pool" "${scope[@]}" --display-name="Mission 15 staging only"
fi
provider=(--workload-identity-pool="$pool" "${scope[@]}")
condition="assertion.repository_id == '1494597266' && assertion.repository_owner_id == '26176760' && assertion.ref == 'refs/heads/staging' && assertion.workflow_ref == '$workflow' && assertion.event_name in ['push','workflow_dispatch']"
mapping="google.subject=assertion.sub,attribute.repository_id=assertion.repository_id"
if "${iam[@]}" providers describe github "${provider[@]}" >/dev/null 2>&1; then
  verb=update-oidc
else
  verb=create-oidc
fi
"${iam[@]}" providers "$verb" github "${provider[@]}" --issuer-uri="$issuer" \
  --attribute-mapping="$mapping" --attribute-condition="$condition"

sa=(gcloud iam service-accounts)
if ! "${sa[@]}" describe "$email" --project="$project" >/dev/null 2>&1; then
  "${sa[@]}" create "$account" --project="$project" --display-name="Mission 15 staging Hosting"
fi
"${sa[@]}" add-iam-policy-binding "$email" --project="$project" \
  --role=roles/iam.workloadIdentityUser \
  --member="principalSet://iam.googleapis.com/projects/$number/locations/global/workloadIdentityPools/$pool/attribute.repository_id/1494597266" --quiet
gcloud projects add-iam-policy-binding "$project" --member="serviceAccount:$email" \
  --role=roles/firebasehosting.admin --condition=None --quiet --format=none
echo "Mission 15 staging access configured. No deployment has run yet."
