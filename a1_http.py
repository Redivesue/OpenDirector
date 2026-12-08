"""Drive PR #636 A1 scenario over the real HTTP API.

Usage: python a1_http.py BASE_URL [--project-name NAME]
Creates a project with two text source nodes, then sends ONE canvas.createGeneration
whose prompt references two new references with `order` omitted. Then a negative case:
same shape but one source missing -> must be rejected with snapshot unchanged.
"""
import json, sys, uuid
import urllib.request

BASE = sys.argv[1].rstrip('/')
NAME = sys.argv[2] if len(sys.argv) > 2 else 'PR636 A1 两个引用（不传 order）'
SESSION = str(uuid.uuid4())
H = {'Content-Type': 'application/json', 'X-OpenDirector-Request': '1', 'X-OpenDirector-Session': SESSION}


def req(method, path, body=None):
    r = urllib.request.Request(BASE + path, method=method, headers=H,
                               data=None if body is None else json.dumps(body).encode())
    try:
        with urllib.request.urlopen(r) as resp:
            return resp.status, json.loads(resp.read() or b'null')
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read() or b'null')


pid = str(uuid.uuid4())
P = f'/api/creation/projects/{pid}'


def cmd(kind, versions=(), **payload):
    c = dict(commandId=str(uuid.uuid4()), projectId=pid, type=kind, expectedVersions=list(versions), payload=payload)
    code, r = req('POST', P + '/commands', c)
    return code, r


def snap():
    return req('POST', P + '/open')[1]


_c = cmd('project.create', name=NAME); assert _c[1].get('status') == 'applied', _c
snap()
sources = []
for i, (title, text) in enumerate([('角色三视图', '主角：短发、红色外套，正/侧/背三视图描述'),
                                   ('角色原图', '主角原始设定：表情温和，手持相机')]):
    spec_id, item_id = str(uuid.uuid4()), str(uuid.uuid4())
    code, r = cmd('creation.batch', operations=[
        dict(type='generationSpec.create', payload=dict(spec=dict(id=spec_id, projectId=pid, kind='text', purpose='draft'))),
        dict(type='canvas.show', payload=dict(
            item=dict(id=item_id, projectId=pid, kind='text', title=title,
                      binding=dict(role='empty', draftSpec=dict(id=spec_id)), position=dict(x=0, y=i * 320))))])
    assert r.get('status') == 'applied', (code, r)
    assert cmd('asset.writeText', name=title + '.md', text=text)[1]['status'] == 'applied'
    s = snap()
    asset = s['assets'][-1]
    item = next(x for x in s['canvasItems'] if x['id'] == item_id)
    code, r = cmd('canvas.materialize', versions=[dict(objectType='canvas_item', id=item_id, revision=item['revision'])],
                  itemId=item_id, asset=dict(assetId=asset['id'], revision=asset['revision'],
                                             fingerprint=asset['fingerprint'], kind=asset['kind']))
    assert r['status'] == 'applied', r
    sources.append(item_id)


def create_generation(source_ids, title):
    spec_id, item_id, refs = str(uuid.uuid4()), str(uuid.uuid4()), [str(uuid.uuid4()) for _ in source_ids]
    references = [dict(id=r, projectId=pid, targetSpecId=spec_id, binding='follow_current', source=dict(id=s))
                  for r, s in zip(refs, source_ids)]  # NOTE: no `order`
    prompt = [dict(type='text', text='根据 '), dict(type='reference', referenceId=refs[0]),
              dict(type='text', text=' 和 '), dict(type='reference', referenceId=refs[1]),
              dict(type='text', text=' 写一段关键帧描述')]
    return item_id, cmd('canvas.createGeneration',
                        spec=dict(id=spec_id, projectId=pid, kind='text', purpose='generation', promptContent=prompt),
                        item=dict(id=item_id, projectId=pid, kind='text', title=title,
                                  binding=dict(role='generation', objectRef=dict(id=spec_id)), position=dict(x=520, y=160)),
                        references=references)


out = {'base': BASE, 'projectId': pid}
before = snap()
item_id, (code, r) = create_generation(sources, '关键帧描述（两个引用）')
after = snap()
out['positive'] = dict(http=code, status=r.get('status'), issues=r.get('issues'),
                       savedOrders=[x['order'] for x in after['references'] if x['active']],
                       newNode=any(x['id'] == item_id for x in after['canvasItems']),
                       referenceCount=len(after['references']))
before_neg = snap()
_, (code, r) = create_generation([sources[0], str(uuid.uuid4())], '缺失来源（应被拒）')
after_neg = snap()
strip = lambda s: {k: v for k, v in s.items() if k not in ('session', 'lease')}
out['negative_missing_source'] = dict(http=code, status=r.get('status'),
                                      issues=[(i.get('code'), i.get('message')) for i in r.get('issues') or []],
                                      snapshotUnchanged=strip(before_neg) == strip(after_neg),
                                      jobs=len(after_neg.get('jobs', [])))
print(json.dumps(out, ensure_ascii=False, indent=1))
