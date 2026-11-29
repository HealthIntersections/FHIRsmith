const path = require('path');
const vm = require('vm');
const { Liquid } = require('liquidjs');

const liquid = new Liquid({ root:path.join(__dirname, '../../tx/html'), extname:'.liquid' });
const now = 1800000000000;
const point = (time, rpm) => ({ time, rpm, mem:1048576, tat:5, block:2, blockMax:50, clientConcepts:6 });
const makeElement = () => ({ children:[], style:{}, attributes:{}, listeners:{}, classList:{ toggle() {} },
  appendChild(child) { child.parentElement = this; this.children.push(child); },
  replaceChildren(...children) { this.children = []; children.forEach(child => this.appendChild(child)); },
  setAttribute(name, value) { this.attributes[name] = value; },
  addEventListener(name, callback) { this.listeners[name] = callback; }
});

const legendText = elements => elements.get('serverMetricsLegend').children
  .flatMap(e => e.children || [e]).map(e => e.text || '').join(' ');
const hatchCalls = (chart, pixel) => {
  const calls = [];
  const ctx = new Proxy({}, { get:(_t, name) => (...args) => calls.push([name, ...args]) });
  chart.plugins[0].beforeDraw({ ctx, chartArea:{left:0,right:20,top:0,bottom:100}, scales:{x:{getPixelForValue:pixel}} });
  return calls;
};

async function render(template, metrics) {
  const html = await liquid.renderFile(template, { metricsJson:JSON.stringify(metrics),
    historyJson:JSON.stringify(metrics.series[0]?.history || []), startTime:now });
  const elements = new Map([...html.matchAll(/id="([^"]+)"/g)].map(m => [m[1], makeElement()]));
  for (const [id, element] of elements) if (id.endsWith('Chart')) element.parentElement = makeElement();
  const charts = [];
  const context = vm.createContext({
    document:{ getElementById:id => elements.get(id), createElement:makeElement, createTextNode:text => ({ text }) },
    Chart:function(canvas, options) {
      Object.assign(this, { canvas, ...options });
      this.update = () => {}; this.destroy = () => {};
      charts.push(this);
    }
  });
  for (const script of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) vm.runInContext(script[1], context);
  return { html, charts, elements };
}

test.each([['cluster-dash-metrics', 3], ['cluster-home-metrics', 6]])('%s renders each process on the memory chart at its real sample times, and the cluster as one line on the rest', async (name, count) => {
  const metrics = { cluster:true, sampledAt:now + 20000, series:[
    { label:'Master m0', status:'ready', history:[point(now, 1), point(now + 10000, 2)] },
    { label:'Worker tx1', status:'restarting', restarts:1, history:[point(now + 3000, 7), { time:now + 12000, rpm:null, mem:null }] },
    { label:'Worker tx2', status:'starting', history:[] }
  ] };
  const { html, charts, elements } = await render(name, metrics);
  expect(charts).toHaveLength(count);
  // the titles' level is the page's (4 unless it says)
  expect(html).toContain('Private memory</h4>');
  // no private memory in the samples (not Linux): the heap change, and the title says so
  expect(elements.get('memoryChartTitle').textContent).toBe('Heap change since start');
  const memory = charts.find(c => c.canvas === elements.get('memoryChart'));
  expect(memory.data.datasets.map(d => d.label)).toEqual(['Master m0', 'Worker tx1', 'Worker tx2']);
  expect(memory.data.datasets[1].data.map(d => d.x)).toEqual([now + 3000, now + 12000]);
  expect(memory.data.datasets[1].data[1].y).toBeNull();
  expect(memory.data.datasets[2].data).toEqual([]);
  expect(new Set(memory.data.datasets.map(d => d.pointStyle)).size).toBe(3);
  for (const chart of charts) {
    if (chart !== memory) expect(chart.data.datasets.map(d => d.label)).toEqual(['Cluster']);
    // at least a minute's axis, ending at the snapshot
    expect(chart.options.scales.x).toMatchObject({ type:'linear', min:now - 40000, max:now + 20000 });
    expect(chart.data.datasets.every(d => d.fill === false && d.spanGaps === false)).toBe(true);
  }
  // the titles say how the processes are combined
  expect(elements.get('requestChartTitle').textContent).toBe('Requests per Minute (all processes)');
  expect(elements.get('tatChartTitle').textContent).toBe('Turnaround Time (mean, all processes)');
  const legend = legendText(elements);
  expect(legend).toContain('Worker tx1 · restarting · 1 restart');
  expect(legend).toContain('Worker tx2 · starting');
});

test('one series alone is drawn in the same style as the cluster\'s', async () => {
  const { charts } = await render('cluster-dash-metrics', { cluster:false, sampledAt:now,
    series:[{ label:'Server', status:'ready', history:[point(now, 1)] }] });
  for (const chart of charts) {
    expect(chart.data.datasets).toHaveLength(1);
    expect(chart.data.datasets[0]).toMatchObject({ label:'Server', fill:false, pointRadius:1.5, borderColor:'#08306b' });
    expect(chart.options.scales.x.min).toBeLessThan(chart.options.scales.x.max);
  }
});

test('refusals are hatched over merged real intervals, with counts in the note and tooltip', async () => {
  const { charts, elements } = await render('cluster-home-metrics', { cluster:true, sampledAt:now + 20000, series:[
    { label:'Master', status:'ready', history:[
      { ...point(now + 5000, 100), intervalStart:now, refused:7 },
      { ...point(now + 20000, 50), intervalStart:now + 5000, refused:0 }
    ] },
    { label:'Worker', status:'ready', history:[
      { ...point(now + 7000, 80), intervalStart:now + 3000, refused:11 },
      { time:now + 10000, refused:null, intervalStart:null }
    ] }
  ] });
  expect(elements.get('serverMetricsShedding').textContent).toContain('18 memory-pressure 503 refusals');
  expect(elements.get('serverMetricsShedding').hidden).toBe(false);
  for (const chart of charts) {
    const calls = hatchCalls(chart, t => (t - now) / 1000);
    expect(calls.filter(c => c[0] === 'rect')).toEqual([['rect', 0, 0, 7, 100]]);
    expect(calls.filter(c => c[0] === 'stroke')).toHaveLength(1); // the hatching, not a red fill
    expect(calls.filter(c => c[0] === 'fillRect')).toEqual([['fillRect', 0, 0, 7, 2]]);
    expect(chart.options.plugins.tooltip.callbacks.afterLabel({raw:{refused:11}})).toContain('11 in this sample');
    expect(chart.options.plugins.tooltip.callbacks.afterLabel({raw:{refused:null}})).toBe('');
  }
});

test('requests per minute is the cluster\'s, summing each sample interval across processes', async () => {
  const minute = 60000;
  const { charts, elements } = await render('cluster-dash-metrics', { cluster:true, sampledAt:now + 3 * minute, series:[
    { label:'Master', status:'ready', intervalMs:minute, history:[point(now, 1), point(now + minute, 2), point(now + 2 * minute, 3)] },
    { label:'Worker', status:'ready', intervalMs:minute, history:[point(now + 2000, 10), { time:now + minute + 2000, rpm:null },
      point(now + 2 * minute + 2000, 30)] }
  ] });
  const rpm = charts.find(c => c.canvas === elements.get('requestChart'));
  expect(rpm.data.datasets).toHaveLength(1);
  expect(rpm.data.datasets[0].data.map(({ x, y }) => ({ x, y }))).toEqual([{ x:now, y:11 }, { x:now + minute, y:2 }, { x:now + 2 * minute, y:33 }]);
  // no memory total in this snapshot: no Total line anywhere
  expect(charts.filter(c => c.data.datasets.some(d => d.label === 'Total'))).toEqual([]);
  expect(legendText(elements)).toContain('requests per minute summed');
});

test('the memory graph: private memory per process, the cgroup\'s Total and the refusal threshold, labelled', async () => {
  const GiB = 2 ** 30;
  const anon = (time, gib) => ({ ...point(time, 1), anon:gib * GiB });
  const { charts, elements } = await render('cluster-home-metrics', { cluster:true, sampledAt:now + 120000, sharedCache:false,
    total:{ group:true, rejectAt:10.2 * GiB, history:[{ time:now, anon:5 * GiB }, { time:now + 60000, anon:null }, { time:now + 120000, anon:6 * GiB }] },
    series:[
      { label:'Master m0', status:'ready', intervalMs:60000, history:[anon(now, 3), anon(now + 60000, 3.5)] },
      { label:'Worker tx1', status:'ready', intervalMs:60000, history:[anon(now + 1000, 2), anon(now + 61000, 2.5)] }
    ] });
  const memory = charts.find(c => c.canvas === elements.get('memoryChart'));
  expect(memory.data.datasets.map(d => d.label)).toEqual(['Master m0', 'Worker tx1', 'Total', 'Refusal threshold']);
  expect(memory.data.datasets[0].data.map(d => d.y)).toEqual([3072, 3584]);
  // the cgroup's own figure, with its gap; not the processes summed
  expect(memory.data.datasets[2].data).toEqual([{ x:now, y:5120 }, { x:now + 60000, y:null }, { x:now + 120000, y:6144 }]);
  const threshold = memory.data.datasets[3];
  expect(threshold.data.map(d => d.y)).toEqual([10.2 * 1024, 10.2 * 1024]);
  expect(threshold.borderDash.length).toBeGreaterThan(0);
  expect(threshold.borderColor).not.toBe(memory.data.datasets[2].borderColor);
  expect(memory.options.scales.y.title.text).toBe('MB private (anon)');
  expect(elements.get('memoryChartTitle').textContent).toBeUndefined();
  const legend = legendText(elements);
  expect(legend).toContain('client concepts summed');
  expect(legend).toContain('on memory, the Total (the cgroup\'s private)');
  expect(legend).toContain('Memory guard refuses above 10.2 GB (the cgroup)');
  // the threshold's value is written on its line
  const texts = [];
  const ctx = new Proxy({}, { get:(_t, name) => name === 'fillText' ? (...args) => texts.push(args[0]) : () => {}, set:() => true });
  memory.plugins[1].afterDatasetsDraw({ ctx, data:memory.data, chartArea:{ left:0, right:100, top:0, bottom:100 },
    scales:{ y:{ getPixelForValue:() => 50 } } });
  expect(texts).toEqual(['refuses above 10.2 GB']);
});

test('client concepts are the cluster\'s: summed, or with the shared cache taken once', async () => {
  const minute = 60000;
  const concepts = (time, n) => ({ ...point(time, 1), clientConcepts:n });
  const series = [
    { label:'Master', status:'ready', intervalMs:minute, history:[concepts(now, 100), concepts(now + minute, 300)] },
    { label:'Worker', status:'ready', intervalMs:minute, history:[concepts(now + 2000, 100), concepts(now + minute + 2000, 300)] }
  ];
  const totalOf = async (sharedCache) => {
    const { charts, elements } = await render('cluster-home-metrics', { cluster:true, sampledAt:now + minute, sharedCache, series });
    return charts.find(c => c.canvas === elements.get('clientCacheChart')).data.datasets.find(d => d.label === 'Cluster').data
      .map(({ x, y }) => ({ x, y }));
  };
  expect(await totalOf(false)).toEqual([{ x:now, y:200 }, { x:now + minute, y:600 }]);
  expect(await totalOf(true)).toEqual([{ x:now, y:100 }, { x:now + minute, y:300 }]);
});

test('past eight processes, no style repeats on the memory graph: the rest are only in the cluster lines and the note', async () => {
  const series = Array.from({ length:11 }, (_v, i) => ({ label:'P' + i, status:'ready', intervalMs:600000, history:[point(now, 1)] }));
  const { charts, elements } = await render('cluster-dash-metrics', { cluster:true, sampledAt:now, series });
  const processes = charts.find(c => c.canvas === elements.get('memoryChart')).data.datasets;
  expect(processes).toHaveLength(8);
  for (const key of ['pointStyle', 'borderColor']) expect(new Set(processes.map(d => d[key])).size).toBe(8);
  expect(new Set(processes.map(d => JSON.stringify(d.borderDash))).size).toBe(8);
  const rpm = charts.find(c => c.canvas === elements.get('requestChart'));
  expect(rpm.data.datasets.map(d => d.label)).toEqual(['Cluster']);
  expect(rpm.data.datasets[0].data.map(({ x, y }) => ({ x, y }))).toEqual([{ x:now, y:11 }]);
  expect(legendText(elements)).toContain('3 more workers are not drawn individually');
});

test('turnaround is averaged over the requests, node blocking is the worst process\'s', async () => {
  const minute = 60000;
  const sample = (time, rpm, tat, block, blockMax) => ({ time, rpm, tat, block, blockMax, mem:1048576, clientConcepts:0 });
  const { charts, elements } = await render('cluster-home-metrics', { cluster:true, sampledAt:now + minute, series:[
    { label:'Master', status:'ready', intervalMs:minute, history:[sample(now, 30, 10, 2, 40), sample(now + minute, 0, 0, 1, 5)] },
    { label:'Worker', status:'ready', intervalMs:minute, history:[sample(now + 2000, 10, 50, 7, 300), sample(now + minute + 2000, 0, 0, 3, 9)] }
  ] });
  const line = id => charts.find(c => c.canvas === elements.get(id)).data.datasets[0].data.map(p => p.y);
  // (30 x 10 + 10 x 50) / 40; with no requests anywhere, the plain mean
  expect(line('tatChart')).toEqual([20, 0]);
  expect(line('blockChart')).toEqual([7, 3]);
  expect(line('blockMaxChart')).toEqual([300, 9]);
  expect(elements.get('blockMaxChartTitle').textContent).toBe('Node Blocking (max, worst process)');
});

test('an empty cluster snapshot still renders without an invented process', async () => {
  const { charts } = await render('cluster-dash-metrics', { cluster:true, sampledAt:now, series:[] });
  expect(charts).toHaveLength(3);
  expect(charts.every(c => c.data.datasets.length === 0)).toBe(true);
  // and says it is waiting for samples, rather than showing empty axes alone
  const texts = [];
  const ctx = new Proxy({}, { get:(_t, name) => name === 'fillText' ? (...args) => texts.push(args[0]) : () => {}, set:() => true });
  charts[0].plugins.find(p => p.id === 'waitingForSamples').afterDatasetsDraw({ ctx, data:charts[0].data,
    chartArea:{ left:0, right:100, top:0, bottom:100 } });
  expect(texts).toEqual(['Waiting for samples']);
});

test.each([[false, 'this process'], [true, 'the cgroup, every process']])('a server without the launcher\'s snapshot: one series of its private memory, and its guard\'s threshold (group %s)', async (group, scope) => {
  const { graphData } = require('../../library/cluster/cluster-metrics');
  const GiB = 2 ** 30;
  const history = [{ ...point(now, 1), anon:GiB, intervalStart:now - 600000 }, { ...point(now + 600000, 2), anon:1.5 * GiB, intervalStart:now }];
  const data = JSON.parse(graphData({ startTime:now - 1000, intervalMs:600000, history }, 'This process', now + 600000,
    { rejectAt:10.2 * GiB, group }));
  const { charts, elements } = await render('cluster-home-metrics', data);
  expect(charts).toHaveLength(6);
  const memory = charts.find(c => c.canvas === elements.get('memoryChart'));
  // private memory, not the heap's change, with the threshold and no Total
  expect(memory.data.datasets.map(d => d.label)).toEqual(['This process', 'Refusal threshold']);
  expect(memory.data.datasets[0].data.map(d => d.y)).toEqual([1024, 1536]);
  expect(memory.options.scales.y.title.text).toBe('MB private (anon)');
  expect(charts.every(c => !c.data.datasets.some(d => d.label === 'Total'))).toBe(true);
  const legend = legendText(elements);
  expect(legend).toContain('This process');
  expect(legend).toContain(`Memory guard refuses above 10.2 GB (${scope})`);
  expect(legend).not.toContain('Total');
  // no threshold to draw: none
  const plain = JSON.parse(graphData({ startTime:now - 1000, intervalMs:600000, history }, 'This process', now + 600000));
  expect(plain.total).toBeNull();
});

test('legend: false - the key goes in a #serverMetricsLegend further down the page, once it has loaded', async () => {
  const metrics = { cluster:true, sampledAt:now + 20000, series:[
    { label:'Master m0', status:'ready', history:[point(now, 1)] },
    { label:'Worker tx1', status:'ready', history:[point(now, 2)] }
  ] };
  const html = await liquid.renderFile('cluster-dash-metrics', { metricsJson:JSON.stringify(metrics), level:3, legend:false });
  expect(html).not.toContain('id="serverMetricsLegend"');
  // as on the page: the script runs while the page is loading, before the key's element exists
  const elements = new Map([...html.matchAll(/id="([^"]+)"/g)].map(m => [m[1], makeElement()]));
  for (const [id, element] of elements) if (id.endsWith('Chart')) element.parentElement = makeElement();
  const listeners = {};
  const document = { readyState:'loading', getElementById:id => elements.get(id), createElement:makeElement,
    createTextNode:text => ({ text }), addEventListener:(name, callback) => { listeners[name] = callback; } };
  const context = vm.createContext({ document, Chart:function() { this.update = () => {}; this.destroy = () => {}; } });
  for (const script of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) vm.runInContext(script[1], context);
  elements.set('serverMetricsLegend', makeElement());
  listeners.DOMContentLoaded();
  const legend = legendText(elements);
  expect(legend).toContain('Master m0');
  expect(legend).toContain('Worker tx1');
});

test('the external requests: their own section and chart, drawn once the page has loaded', async () => {
  const metrics = { cluster:false, sampledAt:now + 20000, series:[
    { label:'This process', status:'ready', history:[{ ...point(now, 1), ext:0, extTat:null }, { ...point(now + 10000, 2), ext:3, extTat:4500 }] }
  ] };
  const html = await liquid.renderFile('cluster-home-metrics', { metricsJson:JSON.stringify(metrics), level:4, legend:false });
  const section = await liquid.renderFile('external-metrics', { level:4,
    external:{ count:'3', average:'4.5 s', span:'24 hours' } });
  expect(section).toContain('External requests <span class="fs-status-meta">· 3 in the last 24 hours, average turnaround 4.5 s</span></h4>');
  // as on the page: the section is further down than the script, and isn't there yet when it runs
  const elements = new Map([...html.matchAll(/id="([^"]+)"/g)].map(m => [m[1], makeElement()]));
  for (const [id, element] of elements) if (id.endsWith('Chart')) element.parentElement = makeElement();
  const listeners = {};
  const charts = [];
  const document = { readyState:'loading', getElementById:id => elements.get(id), createElement:makeElement,
    createTextNode:text => ({ text }), addEventListener:(name, callback) => { listeners[name] = callback; } };
  const context = vm.createContext({ document, Chart:function(canvas, options) {
    Object.assign(this, { canvas, ...options }); charts.push(this); } });
  for (const script of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) vm.runInContext(script[1], context);
  expect(charts.some(c => c.canvas === elements.get('externalChart'))).toBe(false);
  for (const m of section.matchAll(/id="([^"]+)"/g)) elements.set(m[1], makeElement());
  elements.set('serverMetricsLegend', makeElement());
  listeners.DOMContentLoaded();
  const external = charts.find(c => c.canvas === elements.get('externalChart'));
  expect(external.data.datasets[0].data.map(d => d.y)).toEqual([null, 4.5]);
  expect(external.options.scales.y.title.text).toBe('seconds');
  expect(external.options.plugins.tooltip.callbacks.afterLabel({ raw:external.data.datasets[0].data[1] }))
    .toBe('3 external requests in this sample');
  // the key is placed too
  expect(legendText(elements)).toContain('This process');
});
