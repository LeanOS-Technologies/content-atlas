"""The tool guide exposes saved native models without changing the result contract."""
import json
import unittest
import models
import model_view
import reader_support


class TwoViewTests(unittest.TestCase):
    def test_model_guide_embeds_complete_native_sources(self):
        page=model_view.render()
        payload=json.loads(page.split('<script id="result-data" type="application/json">')[1].split('</script>')[0])
        for key in models.MODELS:self.assertEqual(payload['models'][key],models.read(key))
        self.assertIn(reader_support.styles(),page)
        self.assertIn('Tool guide',page)
        self.assertIn('id="catalog-records"',page)
        self.assertNotIn('url("fonts/',page)
