"""Offline checks for desktop gallery search, local images and mobile parity."""
import json
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

from flask import Flask

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root))
from attune import photo_search as gallery


class GalleryTest(unittest.TestCase):
    def setUp(self):
        app = Flask(__name__)
        app.register_blueprint(gallery.gallery)
        self.client = app.test_client()
        self.route = '/api/gallery/wallhaven'
        gallery._cache.clear()
        gallery._recent.clear()

    def test_query(self):
        with patch.object(gallery, '_search', return_value={'data': []}) as call:
            for bad in ('page=0', 'page=101', 'page=x', 'orientation=unknown', 'q='+'a'*81):
                self.assertEqual(self.client.get(self.route + '?' + bad).status_code, 400)
            rejected = self.client.get(self.route, headers={'Sec-Fetch-Site': 'cross-site'})
            self.assertEqual(rejected.status_code, 403)
            call.assert_not_called()
            url = self.route + '?q=id:2319&orientation=tall&uhd=1'
            self.assertEqual(self.client.get(url).status_code, 200)
            self.client.get(url)
            call.assert_called_once_with(dict(q='id:2319', page=1, purity='100', ratios='portrait',
                                              sorting='favorites', atleast='2160x3840'))
            self.client.get(url + '&refresh=1')
            self.assertEqual(call.call_count, 2)
            self.client.get(self.route + '?q=Iron+Man&orientation=wide')
            self.assertEqual(call.call_args.args[0]['atleast'], '1920x1080')
            call.side_effect = ValueError()
            self.assertEqual(self.client.get(self.route).status_code, 502)
            gallery._recent.extend([gallery.time.monotonic()]*40)
            self.assertEqual(self.client.get(self.route).status_code, 429)

    def test_metadata(self):
        one = dict(id='abcdef', purity='sfw', file_type='image/png', file_size=4000000,
                   dimension_x=3840, dimension_y=2160, url='https://invalid.example/')
        batch = [one, dict(one, purity='sketchy'), dict(one, id='../bad'), dict(one, file_type='image/svg+xml')]
        with patch.object(gallery.requests, 'get') as get:
            reply = get.return_value.__enter__.return_value
            reply.status_code = 200
            reply.iter_content.return_value = [json.dumps(dict(data=batch, meta={})).encode()]
            result = self.client.get(self.route + '?q=test').get_json()['data']
            self.assertEqual(len(result), 1)
            self.assertNotIn('url', result[0])
            self.assertEqual(result[0]['file_type'], 'image/png')
            self.assertFalse(get.call_args.kwargs['allow_redirects'])
            reply.iter_content.return_value = [b'x' * (512*1024+1)]
            self.assertEqual(self.client.get(self.route).status_code, 502)

    def test_catalog(self):
        web = root / 'attune/web'
        phone = root / 'mobile/www'
        files = ['gallery.js', 'photo_keywords.js', 'gallery.css', 'photos/catalog.json', 'photos/online.json']
        for name in ('catalog', 'online'):
            photos = json.loads((web/'photos'/(name+'.json')).read_text(encoding='utf-8'))
            self.assertTrue(photos)
            self.assertEqual(len({p['source'] for p in photos}), len(photos))
            for p in photos:
                self.assertIn(p['license'], ['PD', 'CC0'])
                self.assertTrue(p['source'].startswith('https://commons.wikimedia.org/'))
                w,h = sorted((p['width'], p['height']))
                self.assertTrue(w >= 1080 and h >= 1920 and w*h <= 40000000)
                if name == 'catalog':
                    for directory in ['photos/', 'photos/thumbs/']:
                        rel = directory+p['id']+'.jpg'
                        self.assertTrue((web/rel).read_bytes().startswith(b'\xff\xd8'))
                        self.assertLessEqual((web/rel).stat().st_size, 12*1024*1024)
                        files.append(rel)
        for rel in files:
            self.assertTrue((web/rel).stat().st_size, rel)
            self.assertFalse((phone/rel).exists(), rel)


if __name__ == '__main__':
    unittest.main()
