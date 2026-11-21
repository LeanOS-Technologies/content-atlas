"""Portable result export and delivery checks; browser interaction is verified in a browser run."""
import copy
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

import possibilities
import result_html


class ResultHtmlTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.folder = Path(self.temp.name)
        self.doc = {'name': 'A result', 'request': {'requirement': 'Explore content.'}, 'sheets': [
            {'name': 'Steps', 'columns': ['Step ID', 'Name'], 'rows': [{'Step ID': 'S-1', 'Name': 'A piece'}]},
            {'name': 'Links', 'columns': [], 'rows': []},
            {'name': 'Routes', 'columns': [], 'rows': []}]}

    def test_html_is_portable_and_preserves_the_complete_document(self):
        source = copy.deepcopy(self.doc)
        source['name'] = '</script><script>window.injected=true</script>&'
        before = copy.deepcopy(source)
        html = result_html.render(source)
        payload = html.split('<script id="result-data" type="application/json">', 1)[1].split('</script>', 1)[0]
        self.assertEqual(json.loads(payload), before)
        self.assertEqual(source, before)
        self.assertNotIn('</script><script>window.injected', html)
        self.assertNotIn('<script src=', html)
        self.assertNotIn('<link rel="stylesheet"', html)
        self.assertIn('Channel and placement', html)

    def test_saved_export_preserves_json_routes_and_existing_workbook(self):
        for name, value in [('possibilities.json', json.dumps(self.doc).encode()),
                            ('routes.json', b'[]\n'), ('possibilities.xlsx', b'existing workbook')]:
            (self.folder/name).write_bytes(value)
        before = {p.name:p.read_bytes() for p in self.folder.iterdir()}
        self.assertIsNone(possibilities.main(['export-html', str(self.folder)]))
        first = (self.folder/'possibilities.html').read_bytes()
        self.assertIsNone(possibilities.main(['export-html', str(self.folder)]))
        self.assertEqual(first,(self.folder/'possibilities.html').read_bytes())
        for name, data in before.items():
            self.assertEqual((self.folder/name).read_bytes(), data)
        self.assertIn('href="possibilities.xlsx"', first.decode())

    def test_final_delivery_requests_open_once_with_the_generated_file(self):
        (self.folder/'possibilities.json').write_text(json.dumps(self.doc))
        with mock.patch.object(possibilities,'open_html',return_value=True) as opened:
            self.assertIsNone(possibilities.main(['export-html',str(self.folder),'--open']))
        opened.assert_called_once_with(self.folder/'possibilities.html')
        self.assertTrue((self.folder/'possibilities.html').is_file())

    def test_failed_browser_open_retains_a_usable_export_and_reports_failure(self):
        (self.folder/'possibilities.json').write_text(json.dumps(self.doc))
        with mock.patch.object(possibilities,'open_html',return_value=False):
            self.assertEqual(possibilities.main(['export-html',str(self.folder),'--open']),1)
        self.assertTrue((self.folder/'possibilities.html').is_file())

    def test_intermediate_writes_html_without_importing_workbook_dependencies(self):
        (self.folder/'possibilities.json').write_text(json.dumps(self.doc))
        tool = Path(possibilities.__file__)
        done = subprocess.run([sys.executable,'-S',str(tool),'export-html',str(self.folder)],capture_output=True,text=True)
        self.assertEqual(done.returncode,0,done.stdout+done.stderr)
        html = (self.folder/'possibilities.html').read_text()
        self.assertNotIn('href="possibilities.xlsx"', html)
        self.assertIn('possibilities.html', (self.folder/'summary.md').read_text())


if __name__ == '__main__':
    unittest.main()
