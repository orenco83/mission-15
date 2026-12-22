"""Run the real bootstrap script with a fake gcloud, never real credentials."""
from pathlib import Path
import tempfile
import os
import subprocess
import unittest


class Bootstrap(unittest.TestCase):
    def run_setup(self, mode, answer="yes", arg=None):
        with tempfile.TemporaryDirectory() as directory:
            cli = Path(directory) / "gcloud"
            cli.write_text("""#!/bin/bash
echo "$*" >> "$LOG"
case "$*" in
  'projects describe'*) if [[ "$MODE" = mismatch ]]; then echo 123; else echo 51555941406; fi;;
  'iam roles describe'*|'iam service-accounts describe'*|'iam workload-identity-pools describe'*) exit 1;;
  'iam workload-identity-pools providers list'*) if [[ "$MODE" = foreign ]]; then echo other; fi;;
esac
""")
            cli.chmod(0o700)
            log = Path(directory) / "log"
            result = subprocess.run(["bash","authorize"]+([arg] if arg else []),
                env={"PATH":directory+":"+os.environ["PATH"],"LOG":str(log),"MODE":mode},
                input=answer+"\n", text=True, capture_output=True)
            return result.returncode, log.read_text()

    def test_scoped(self):
        status, calls = self.run_setup("normal")
        self.assertEqual(status,0)
        self.assertIn("refs/heads/staging-infra",calls)
        self.assertIn("workflow_ref",calls)
        self.assertIn("attribute.repository_id/1494597266",calls)
        self.assertIn("firebaseauth.configs.update",calls)
        self.assertNotRegex(calls,r"datastore.entities|firebaseauth.users|roles/editor|roles/owner|keys create|billing")

    def test_guardrails(self):
        for mode,answer in [("mismatch","yes"),("foreign","yes"),("normal","no")]:
            status,calls=self.run_setup(mode,answer)
            self.assertNotEqual(status,0)
            self.assertNotIn("add-iam-policy-binding",calls)

    def test_revoke(self):
        status,calls=self.run_setup("normal",arg="revoke")
        self.assertEqual(status,0)
        self.assertIn("remove-iam-policy-binding",calls)
        self.assertIn("service-accounts disable",calls)


if __name__=="__main__":
    unittest.main()
