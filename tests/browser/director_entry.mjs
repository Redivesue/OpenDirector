import assert from 'node:assert/strict';
import { mkdir, writeFile, rename } from 'node:fs/promises';
import { addCanvasNode } from './canvas_creation.mjs';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright-core');
const base = process.env.CREATION_WEB_URL ?? 'http://127.0.0.1:5179';
const out = process.env.DIRECTOR_ENTRY_ARTIFACTS ?? '/tmp/director-entry';
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ headless: true,
  ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
const results = [];
try {
  for (const locale of ['en-US', 'zh-CN']) {
    const page = await browser.newPage({ locale, recordVideo: { dir: out }, viewport: { width: 1600, height: 1050 } });
    page.setDefaultTimeout(20000);
    await page.addInitScript((locale) => {
      localStorage.setItem('opendirector.modelSetup.v1', 'dismissed');
      localStorage.setItem('opendirector.locale.v1', locale);
    }, locale);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const headers = { 'X-OpenDirector-Request': '1' };
    const request = async (path, data) => {
      const response = data ? await page.request.post(base + path, { headers, data })
        : await page.request.get(base + path, { headers });
      assert.ok(response.ok(), await response.text());
      return response.json();
    };
    assert.equal((await request('/api/creation-test-health')).isolated, true);
    const id = crypto.randomUUID();
    await request(`/api/creation/projects/${id}/commands`, { projectId: id,
      commandId: crypto.randomUUID(), type: 'project.create', payload: { name: `Director entry ${locale} ${id.slice(0, 6)}` } });
    const read = () => request(`/api/creation/projects/${id}`);
    const poll = async (fn) => {
      for (let n = 0; n < 150; n++) { const s = await read(); if (fn(s)) return s; await page.waitForTimeout(100); }
      throw Error('Timed out waiting for authoritative project state');
    };
    const en = locale === 'en-US';
    await page.goto(`${base}/ai-tool/ai-canvas/${id}`);
    await page.getByText(en ? 'Saved on this device' : '已保存到本机', { exact: true }).waitFor();
    const collapse = page.getByRole('button', { name: /^(Collapse AI chat|收起 AI 对话)$/ });
    if (await collapse.isVisible()) await collapse.click();
    assert.equal((await read()).canvasItems.length, 0);
    const transform = () => page.locator('.react-flow__viewport').getAttribute('style');
    const region = await page.locator('.cw-canvas-region').boundingBox();
    const x = region.x + region.width / 2, y = region.y + region.height - 180;
    const beforePan = await transform();
    await page.mouse.move(x,y); await page.mouse.down({button:'middle'});
    await page.mouse.move(x+90,y+40,{steps:8}); await page.mouse.up({button:'middle'});
    await page.waitForTimeout(250);
    assert.notEqual(await transform(), beforePan);
    const beforeZoom = await transform();
    await page.keyboard.down('Control'); await page.mouse.wheel(0,-200); await page.keyboard.up('Control');
    await page.waitForTimeout(300);
    assert.notEqual(await transform(), beforeZoom);
    const ids = [];
    for (const title of ['Blocking A', 'Blocking B']) {
      await addCanvasNode(page, en ? 'Director Stage' : '导演台');
      const s = await poll(s => s.canvasItems.length === ids.length + 1);
      const item = s.canvasItems.find(i => !ids.includes(i.id)); ids.push(item.id);
      const node = page.locator(`.react-flow__node[data-id="${item.id}"]`);
      await node.locator('.cw-node-title').dblclick();
      await node.locator('.cw-node-title-input').fill(title);
      await node.locator('.cw-node-title-input').press('Enter');
      await poll(s => s.canvasItems.find(i=>i.id===item.id)?.title === title);
      if (ids.length === 1) {
        const h = await node.locator('.cw-node-type').boundingBox();
        await page.mouse.move(h.x+h.width/2,h.y+h.height/2); await page.mouse.down();
        await page.mouse.move(h.x-520,h.y+100,{steps:12}); await page.mouse.up();
        await poll(s=>s.canvasItems.find(i=>i.id===item.id).position.x !== item.position.x);
      }
    }
    await page.locator('.cw-workspace').focus(); await page.keyboard.press('Shift+1'); await page.waitForTimeout(400);
    const card = page.locator(`.react-flow__node[data-id="${ids[0]}"]`);
    const beforeMove = await read(); const initial = beforeMove.canvasItems.find(i=>i.id===ids[0]).position;
    const box = await card.locator('.cw-node-type').boundingBox();
    await page.mouse.move(box.x+box.width/2,box.y+box.height/2); await page.mouse.down();
    await page.mouse.move(box.x+115,box.y+65,{steps:12}); await page.mouse.up();
    const moved = await poll(s=>JSON.stringify(s.canvasItems.find(i=>i.id===ids[0]).position)!==JSON.stringify(initial));
    const finalPosition = moved.canvasItems.find(i=>i.id===ids[0]).position;
    await page.locator('.cw-workspace').focus();
    await page.keyboard.press(process.platform==='darwin'?'Meta+z':'Control+z');
    await poll(s=>JSON.stringify(s.canvasItems.find(i=>i.id===ids[0]).position)===JSON.stringify(initial));
    await page.keyboard.press(process.platform==='darwin'?'Meta+Shift+z':'Control+Shift+z');
    await poll(s=>JSON.stringify(s.canvasItems.find(i=>i.id===ids[0]).position)===JSON.stringify(finalPosition));
    const associations = (await read()).canvasItems.map(i=>({ id:i.id, title:i.title, position:i.position, editorId:i.binding.objectRef.id }));
    assert.equal(new Set(associations.map(i=>i.editorId)).size,2);
    const open = async (itemId) => {
      const n = page.locator(`.react-flow__node[data-id="${itemId}"]`);
      await n.locator('.cw-card-stage-summary').dblclick();
      await page.locator('.cw-stage-dialog canvas').waitFor();
      await page.getByRole('button',{name:en?'Apply edits':'应用编辑',exact:true}).waitFor();
    };
    await open(ids[0]);
    assert.equal(await page.locator('.cw-stage-object-list button').count(),0);
    const outputBefore = (await read()).editorDocuments;
    const viewport = page.locator('.cw-stage-dialog canvas'); const vb=await viewport.boundingBox();
    const pixelsBefore=await viewport.screenshot();
    await page.mouse.move(vb.x+vb.width/2,vb.y+vb.height/2); await page.mouse.down();
    await page.mouse.move(vb.x+vb.width/2+120,vb.y+vb.height/2+45,{steps:12}); await page.mouse.up();
    assert.notDeepEqual(await viewport.screenshot(),pixelsBefore,'orbit must change the actual rendered scene');
    await page.getByRole('button',{name:en?'+ Person':'+ 人物',exact:true}).click();
    assert.equal(await page.locator('.cw-stage-object-list button').count(),1);
    const refuse = async route => {
      const body=route.request().postDataJSON();
      if(body.payload?.operations?.some(op=>op.type==='editor.save'))
        return route.fulfill({status:422,contentType:'application/json',body:JSON.stringify({detail:'fixture: stage save refused'})});
      return route.continue();
    };
    await page.route('**/commands',refuse);
    await page.getByRole('button',{name:en?'Apply edits':'应用编辑',exact:true}).click();
    await page.getByRole('alert').filter({hasText:'fixture: stage save refused'}).waitFor();
    assert.deepEqual((await read()).editorDocuments,outputBefore);
    await page.unroute('**/commands',refuse);
    await page.getByRole('button',{name:en?'Apply edits':'应用编辑',exact:true}).click();
    await page.locator('.cw-stage-dialog').waitFor({state:'hidden'});
    const persisted=await poll(s=>s.editorDocuments.some(d=>d.id===associations[0].editorId&&d.data.objects.length===1));
    const scene = persisted.editorDocuments.find(d=>d.id===associations[0].editorId);
    assert.deepEqual(scene.data.cameras,outputBefore.find(d=>d.id===scene.id).data.cameras,'editor orbit must not change output cameras');
    const personId=scene.data.objects[0].id;
    await page.reload();
    await page.getByText(en?'Saved on this device':'已保存到本机',{exact:true}).waitFor();
    await page.locator('.cw-workspace').focus(); await page.keyboard.press('Shift+1'); await page.waitForTimeout(400);
    assert.deepEqual((await read()).canvasItems.map(i=>({id:i.id,title:i.title,position:i.position,editorId:i.binding.objectRef.id})),associations);
    await page.screenshot({path:`${out}/canvas-${locale}.png`});
    await open(ids[0]); assert.equal(await page.locator('.cw-stage-object-list button').count(),1);
    assert.equal((await read()).editorDocuments.find(d=>d.id===scene.id).data.objects[0].id,personId);
    await page.screenshot({path:`${out}/stage-${locale}.png`});
    await page.getByRole('button',{name:en?'Close editor':'关闭编辑器',exact:true}).click();
    await open(ids[1]); assert.equal(await page.locator('.cw-stage-object-list button').count(),0);
    await page.getByRole('button',{name:en?'Close editor':'关闭编辑器',exact:true}).click();
    assert.deepEqual(errors,[]);
    await writeFile(`${out}/project-${locale}.json`, JSON.stringify(await read(), null, 2));
    results.push({locale,projectId:id,associations,personId,passed:true});
    const video = page.video();
    await page.close();
    await rename(await video.path(), `${out}/workflow-${locale}.webm`);
  }
  await writeFile(`${out}/results.json`,JSON.stringify(results,null,2));
  console.log(JSON.stringify(results,null,2));
} finally { await browser.close(); }
