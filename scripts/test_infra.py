"""Exercise release decisions with in-memory fixtures. No cloud connection."""
import unittest
from unittest.mock import Mock
import configure_infra as infra


class Infrastructure(unittest.TestCase):
    db = {"name": "projects/mission15-staging/databases/(default)",
          "locationId": "us-central1", "type": "FIRESTORE_NATIVE"}
    release = {"rulesetName": infra.PROJECT + "/rulesets/current"}
    source = {"source": {"files": [{"content": infra.SOURCE}]}}

    def test_create_only_if_empty(self):
        api = Mock(side_effect=[{}, {}, {"databases": [self.db]}])
        infra.database(api)
        self.assertEqual(api.call_args_list[1].args[1]["locationId"], "us-central1")

    def test_stop_on_other_location(self):
        api = Mock(return_value={"databases": [dict(self.db, locationId="other")]})
        with self.assertRaises(RuntimeError):
            infra.database(api)
        api.assert_called_once_with(infra.DATABASES)

    def test_existing_rules_protected(self):
        api = Mock(side_effect=[self.release, {"source":{"files":[{"content":"unexpected"}]}}])
        with self.assertRaises(RuntimeError):
            infra.publish(api)
        self.assertEqual(api.call_count, 2)

    def test_publish_then_noop(self):
        api = Mock(side_effect=[None, {"name":self.release["rulesetName"]}, {},
                                self.release,self.source,self.release,self.source])
        infra.publish(api)
        infra.publish(api)
        self.assertEqual(api.call_count, 7)

    def test_domain_only(self):
        old = ["mission15-staging.web.app", "mission15-staging.firebaseapp.com"]
        new = {"authorizedDomains": old + ["staging.mission15.wiztch.com"]}
        api = Mock(side_effect=[{"authorizedDomains":old}, {}, new, new, new])
        infra.staging_domain(api)
        infra.staging_domain(api)
        self.assertEqual(api.call_args_list[1].args,
                         (infra.CONFIG+"?updateMask=authorizedDomains",new,"PATCH"))
        self.assertEqual(api.call_count,5)

    def test_reject_missing_domains(self):
        api = Mock(return_value={})
        with self.assertRaises(RuntimeError):
            infra.staging_domain(api)
        api.assert_called_once_with(infra.CONFIG)

    def test_narrow_auth_update(self):
        enabled = {"signIn":{"email":{"enabled":True,"passwordRequired":True}}}
        api = Mock(side_effect=[{}, {}, enabled, enabled])
        infra.authentication(api)
        infra.authentication(api)
        self.assertEqual(api.call_args_list[1].args, (
            infra.CONFIG + "?updateMask=signIn.email.enabled,signIn.email.passwordRequired",
            enabled,"PATCH"))
        self.assertEqual(api.call_count,4)


if __name__ == "__main__":
    unittest.main()
