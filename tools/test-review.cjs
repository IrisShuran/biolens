// Run alongside node tools/preview.cjs 4188. Optional argument: preview port.
const assert = require('node:assert/strict');
const {connect} = require('./cdp-browser.cjs');
const net = require('node:net');
const base = 'http://127.0.0.1:' + Number(process.argv[2] || 4188) + '/';

async function test() {
  // Take a free port so the driver starts its own preconfigured browser.
  const port = await new Promise((resolve, reject) => {
    const server = net.createServer();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const chosen = server.address().port;
      server.close(() => resolve(chosen));
    });
  });
  const b = await connect({port, width:1440, height:900});
  const missing = new Set();
  b.on('Network.responseReceived', ({response}) => {
    if (response.status >= 400) missing.add(response.status + ' ' + response.url);
  });
  await b.send('Network.enable');
  const evaluate = b.evaluate;
  const click = selector => evaluate('document.querySelector(' + JSON.stringify(selector) + ').click()');
  const read = selector => evaluate('document.querySelector(' + JSON.stringify(selector) + ').textContent');
  const fill = (selector, val) => evaluate('(()=>{const input=document.querySelector(' + JSON.stringify(selector) + '); input.value=' + JSON.stringify(val) + ';input.dispatchEvent(new Event("input",{bubbles:true}))})()');
  const topics = ['water','size','osmosis','pump'];
  const capture = async name => {
    if (process.argv.includes('--shots')) await b.screenshot('qa/review-' + name + '.png');
  };
  try {
    for (const page of ['index.html','curriculum.html']) {
      await b.goto(base + page + '?lang=en');
      const list = page === 'index.html' ? '.home-module-grid' : '.map-quick-links';
      await b.waitFor('document.readyState === "complete" && document.documentElement.lang === "en" && document.querySelector("' + list + '")');
      const links = await evaluate(`Array.from(document.querySelectorAll('${list} a'),a=>[a.innerText,new URL(a.href).searchParams.get('topic')])`);
      assert.equal(links.length,11);
      assert.deepEqual(links.map(x=>x[1]).filter(Boolean).sort(),topics.slice().sort());
      assert.doesNotMatch(links.map(x=>x[0]).join(' '), /[\u4e00-\u9fff]/);
      if (process.argv.includes('--shots')) {
        await evaluate(`document.querySelector('${list}').scrollIntoView({block:'center',behavior:'instant'})`);
        await capture(page.split('.')[0]);
      }
      await evaluate(`document.querySelector('${list} a[href*="topic=water"]').click()`);
      await b.waitFor('location.pathname.endsWith("review.html") && document.querySelector(".water-grid")');
      assert.equal(await evaluate('document.documentElement.lang'),'en');
    }
    for (const topic of topics) {
      await b.setViewport(1440,900);
      await b.goto(base+'review.html?topic='+topic+'&lang=zh');
      await b.waitFor('document.querySelector("#choices button")');
      if (topic === 'water') assert.equal(await evaluate('document.querySelectorAll(".water-svg line[stroke-dasharray]").length'),0);
      if (topic === 'osmosis') assert.equal(await evaluate('document.querySelectorAll(".osm-flow").length'),0);
      await click('#choices button');
      await b.waitFor('document.querySelector(".review-heading").getAnimations().every(a=>a.playState==="finished")');
      await capture(topic);
      assert.equal(await evaluate('document.getElementById("feedback").hidden'),false);
      await fill('#response', '观察结果');
      await click('#check summary');
      await click('#criteria input');
      if (topic==='water') {
        const bond = 'document.querySelectorAll(".water-svg line[stroke-dasharray]").length';
        assert.equal(await evaluate(bond),1);
        await click('[data-water=turn]');
        assert.equal(await evaluate(bond),0);
        await click('[data-water=align]');
        await fill('[data-water=gap]',90);
        assert.equal(await evaluate(bond),0);
        await click('[data-water=charges]');
      } else if (topic==='size') {
        assert.match(await read('.size-stats'),/24 μm²/);
        await b.click('[data-compare]');
        assert.deepEqual(await evaluate('Array.from(document.querySelectorAll(".size-stats strong"),x=>x.textContent)'),['48 μm²','8 μm³','6 μm⁻¹']);
        await click('[data-ball]');
        await fill('.size-range input',1.5);
        assert.equal(await read('.size-stats > div:last-child strong'),'4 μm⁻¹');
      } else if (topic==='osmosis') {
        assert.equal(await read('[data-osm=in]'),'−7.43');
        assert.equal(await read('[data-osm=out]'),'−2.48');
        await click('[data-osm=plant]');
        await fill('[data-osm=pressure]',4.95);
        assert.equal(await read('[data-osm=direction]'),'水净流入');
        assert.equal(await read('[data-osm=diff]'),'0.0028');
        await fill('[data-osm=pressure]',4.9555);
        assert.equal(await read('[data-osm=direction]'),'水净流出');
        assert.equal(await read('[data-osm=diff]'),'−0.0027');
        await click('[data-osm=balance]');
        assert.equal(await read('[data-osm=diff]'),'0.00');
        assert.equal(await read('[data-osm=direction]'),'水无净移动');
        await fill('[data-osm=inside]',.20);
        await fill('[data-osm=outside]',.20);
        await fill('[data-osm=pressure]',2);
        assert.equal(await read('[data-osm=tone]'),'内外蔗糖浓度相同');
        assert.equal(await read('[data-osm=direction]'),'水净流出');
        assert.equal(await read('[data-osm=diff]'),'−2.00');
        await click('[data-osm=after]');
        await fill('[data-osm=a]',3);
        await fill('[data-osm=b]',-3);
        await fill('[data-osm=zero]',.25);
        await click('[data-osm=check]');
        assert.match(await read('[data-osm=hint]'),/正确/);
        if (process.argv.includes('--shots')) {
          await evaluate('document.querySelector(".osm-practice").scrollIntoView({block:"center"})');
          await capture('plot');
        }
      } else {
        assert.ok(await evaluate('Number(document.querySelector(".bp-leaks").getAttribute("opacity"))>0'));
        await click('[data-pump=play]');
        assert.equal(await evaluate('document.querySelector(".bp-scene").classList.contains("bp-flow")'),true);
        await click('[data-pump=play]');
        await click('[data-pump=step]');
        await click('[data-pump=off]');
        for (let step = 3; step <= 6; step++) {
          await click('[data-pump=step]');
          assert.equal(await read('.bp-count'),`第 ${step} / 6 步`);
        }
        assert.equal(await read('.bp-title'),'向胞内释放 K⁺');
        await click('[data-pump=step]');
        assert.equal(await read('.bp-title'),'泵已停止');
        await evaluate('document.querySelector("[data-pump=step]").focus()');
        for (let i=0;i<4;i++) await click('[data-pump=step]');
        assert.equal(await read('.bp-strength'),'弱');
        assert.equal(await evaluate('document.activeElement.dataset.pump'),'on');
        await click('[data-pump=on]');
        assert.equal(await read('.bp-count'),'第 1 / 6 步');
        await click('[data-pump=step]');
        assert.equal(await evaluate('document.querySelector(".bp-track div").style.width'),'20%');
      }
      await click('[data-language=en]');
      assert.equal(await evaluate('document.querySelector("#response").value'),'观察结果');
      assert.match(await read('#progress'),/1 \/ 3/);
      assert.equal(await evaluate('document.querySelector("#choices button").getAttribute("aria-pressed")'),'true');
      assert.doesNotMatch(await evaluate('document.body.innerText.replace("中文","").replace("观察结果","")'),/[\u4e00-\u9fff]/);
      if (topic==='water') assert.equal(await evaluate('document.querySelector("[data-water=gap]").value'),'90');
      if (topic==='size') assert.match(await read('[data-count]'),/8/);
      if (topic==='osmosis') {
        assert.match(await read('[data-osm=hint]'),/Correct/);
        assert.equal(await read('[data-osm=tone]'),'Equal sucrose concentrations');
        assert.equal(await read('[data-osm=direction]'),'Net flow out');
      }
      if (topic==='pump') assert.equal(await read('.bp-count'),'Step 2 of 6');
      for (const w of [1024,820,768,390,320]) {
        await b.setViewport(w,w>800?950:844,w<760);
        const overflow = await evaluate('document.documentElement.scrollWidth-innerWidth');
        assert.ok(overflow<=1, topic+' at '+w+' overflows by '+overflow);
        if (w===390) {
          await evaluate('window.scrollTo(0,0)');
          await capture(topic+'-mobile');
        }
      }
      await click('[data-language=zh]');
      assert.match(await read('#progress'),/已涵盖/);
      console.log(topic, 'OK');
    }
    assert.deepEqual(b.pageErrors,[]);
    assert.deepEqual([...missing],[]);
    assert.deepEqual(b.consoleErrors,[]);
    console.log('Navigation, calculations, language changes and layout passed.');
  } finally { await b.close(); }
}
test().catch(error => {console.error(error); process.exitCode=1;});
