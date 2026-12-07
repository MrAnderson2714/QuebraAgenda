"""Static architecture checks. Run: python tests/validate_structure.py"""
from pathlib import Path
from html.parser import HTMLParser
import re
root=Path(__file__).resolve().parents[1]
class Assets(HTMLParser):
 def __init__(self):super().__init__();self.refs=[]
 def handle_starttag(self,tag,attrs):
  d=dict(attrs);url=d.get('src') or (d.get('href') if tag=='link' else None)
  if url and not url.startswith(('http:','https:','data:','about:','#')):self.refs.append(url.split('?')[0])
for html in [root/'index.html',*(root/'pages').glob('*.html')]:
 parser=Assets();parser.feed(html.read_text());
 for ref in parser.refs:assert (html.parent/ref).resolve().is_file(),f'{html}: missing {ref}'
 assert not re.search(r'<script(?![^>]*src=)[^>]*>\s*[^<\s]',html.read_text()),f'Inline script: {html}'
for file in ['quebra.json.gz','nd.json.gz','ibge.json.gz','metas.json']:
 assert (root/file).is_file(),file
for page in ['quebra','antiquebra','conversao','glossario']:
 assert (root/'pages'/f'{page}.html').is_file()
print('PASS: relative assets, data files, page modules and external scripts')
