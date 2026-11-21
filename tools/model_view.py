"""Tool guide from saved Content Atlas models. No derivation or venture run.

python3 tools/model_view.py [--out FILE] [--check]
"""
import argparse
import json
from pathlib import Path
from html import escape
import atlas
import models
import reader_support as support

OUT=models.ROOT/'view/index.html'
NAMES={'space':('Reader, form and place','The reader states, audiences, formats, channels, ownership and placements the tool understands.'),'place':('Content units','How content units combine the declared dimensions.'),'fit_maps':('Fit and compatibility','Which combinations fit, and how their grades are recorded.'),'recipes':('Ways to make content','Reusable constructions, their prerequisites, risks and intended response.'),'transformations':('Connections and reuse','How one form of content can lead to another.')}


def render():
    native={key:models.read(key) for key in models.MODELS}
    tables=[];entries=[]
    for key,(title,meaning) in NAMES.items():
        source=atlas.load(key)
        for name,t in source.items():tables.append({'model':key,'name':name,'columns':t.header,'rows':t.rows})
        entries.append('<article class="entry-card"><span class="eyebrow">'+str(len(source))+' tables</span><strong>'+escape(title)+'</strong><span>'+escape(meaning)+'</span><a class="entry-action" href="#model='+key+'" data-model="'+key+'">View '+escape(title)+'</a></article>')
    for name,rel in atlas.LAYOUT['documents'].items():
        d=json.loads((models.ROOT/rel).read_text());native[name]=d
        records=d.get('tables') or [d]
        for t in records:
            tables.append({'model':'composition','name':t.get('title') or name,'columns':t['columns'],'rows':t['rows']})
    entries.append('<article class="entry-card"><span class="eyebrow">Composition</span><strong>Templates and examples</strong><span>Inspect the declared composition documents and the structure they use.</span><a class="entry-action" href="#model=composition" data-model="composition">View templates and examples</a></article>')
    outputs=support.output_files(['request.json','filter.json','possibilities.json','possibilities.html','possibilities.xlsx','summary.md','routes.json','work-result.md'])
    body=support.atlas_skills(models.ROOT)+outputs+'<div class="entry-grid">'+''.join(entries)+'</div><h2 id="definitions">Explore the declared space</h2><div class="toolbar"><label>Model<select id="model">'+''.join('<option value="'+key+'">'+escape(title)+'</option>' for key,(title,_) in NAMES.items())+'<option value="composition">Templates and examples</option></select></label><label>Table<select id="table"></select></label><button class="quiet" id="export" type="button">Export model JSON</button></div><p id="catalog-status" role="status"></p><div id="catalog-records"></div><div class="pagination"><button class="quiet" id="previous" type="button">Previous</button><span id="catalog-page"></span><button class="quiet" id="next" type="button">Next</button></div>'
    script=(Path(__file__).parent/'tool_catalog.js').read_text()
    return support.tool_shell('Content Atlas','What the tool can work with','Explore the concepts, compatibility rules and reusable constructions Content Atlas brings to a content task. These are the tool’s definitions; task-specific possibilities are delivered in a result.',body,{'view':'tool','models':native,'tables':tables},script)


def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--out',type=Path);p.add_argument('--check',action='store_true');a=p.parse_args();out=a.out or OUT;content=render()
    if a.check:return 0 if out.exists() and out.read_text()==content else 1
    out.parent.mkdir(parents=True,exist_ok=True);out.write_text(content,encoding='utf-8');print(out);return 0

if __name__=='__main__':raise SystemExit(main())
