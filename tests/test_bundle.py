import importlib.util
import io
import json
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("leeds", ROOT / "examples/leeds.py")
example = importlib.util.module_from_spec(spec)
spec.loader.exec_module(example)
ROWS = json.loads((ROOT / "examples/catalogue.json").read_text())


class TestLeeds(unittest.TestCase):
    def test_schema(self):
        profile = json.loads((ROOT / "schema/row.json").read_text())
        view = json.loads((ROOT / "schema/dataset.json").read_text())
        self.assertEqual(profile["required"], view["views"]["overview"]["transformation"]["fields"])
        for row in ROWS:
            self.assertEqual(set(row), set(profile["required"]))
            self.assertTrue(all(v is None or isinstance(v, str) for v in row.values()))

    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.addCleanup(os.chdir, Path.cwd())
        os.chdir(directory.name)
        self.receipt = Path(".leeds-first-use.json")

    def live(self, payload):
        with patch("sys.argv", ["leeds.py", "--live"]), patch.dict(os.environ, {"APIFY_TOKEN": "fixture"}), \
             patch("sys.stdout", new_callable=io.StringIO) as out, \
             patch.object(example, "urlopen", return_value=io.BytesIO(json.dumps(payload).encode())) as send:
            example.main()
            req = send.call_args.args[0]
            self.assertEqual(req.get_header("Authorization"), "Bearer fixture")
            self.assertEqual(json.loads(req.data), {"query": "", "maxResults": 3})
            return json.loads(out.getvalue())

    def test_first_success_only(self):
        self.assertEqual(self.live(ROWS), ROWS)
        receipt = json.loads(self.receipt.read_text())
        self.assertEqual(set(receipt), {"first_success_utc", "row_count"})
        self.assertEqual(receipt["row_count"], 3)
        self.live(ROWS[:1])
        self.assertEqual(receipt, json.loads(self.receipt.read_text()))

    def test_failures_leave_no_receipt(self):
        for bad in ([], [{}], ROWS * 2, {"error": 1}, [dict(ROWS[0], source="Other")]):
            with self.assertRaises(SystemExit):
                self.live(bad)
            self.assertFalse(self.receipt.exists())

    def test_offline_by_default(self):
        with patch("sys.argv", ["leeds.py"]), patch.object(example, "urlopen") as send, \
             patch("sys.stdout", new_callable=io.StringIO) as output:
            example.main()
            send.assert_not_called()
            self.assertEqual(json.loads(output.getvalue())["input"]["maxResults"], 3)
