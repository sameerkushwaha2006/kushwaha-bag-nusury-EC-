const assert = require('node:assert/strict');
const test = require('node:test');
const { isEnabled, generateCareGuide, identifyPlant } = require('../utils/plantCareAI');

test('AI plant care requires a configured server key', t => {
  const original = process.env.OPENAI_API_KEY;
  t.after(() => {
    if (original === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = original;
  });
  delete process.env.OPENAI_API_KEY;
  assert.equal(isEnabled(), false);
  process.env.OPENAI_API_KEY = 'local-test-placeholder';
  assert.equal(isEnabled(), true);
});

test('sends catalog care data and reads the assistant text', async () => {
  const request = async (url, options) => {
    assert.equal(url, 'https://api.openai.com/v1/responses');
    assert.equal(options.method, 'POST');
    const body = JSON.parse(options.body);
    assert.equal(body.store, false);
    assert.deepEqual(JSON.parse(body.input), {
      name: 'Peace lily', nameHindi: '', category: 'indoor',
      care: { sunlight: 'Indirect light', water: '', soil: '', fertilizer: '', temperature: '' }
    });
    return Response.json({
      status: 'completed',
      output: [{ type: 'message', role: 'assistant', content: [{ type: 'output_text', text: 'Keep in indirect light.' }] }]
    });
  };
  const guide = await generateCareGuide({
    name: 'Peace lily', category: 'indoor', careTips: { sunlight: 'Indirect light' },
    privateNotes: 'Excluded'
  }, request);
  assert.equal(guide, 'Keep in indirect light.');
});

test('rejects upstream errors and incomplete output', async () => {
  await assert.rejects(generateCareGuide({}, async () => new Response('', { status: 429 })), /provider/);
  await assert.rejects(generateCareGuide({}, async () => Response.json({ status: 'incomplete' })), /incomplete/);
});

test('photo identification forwards one image and uses a private response', async () => {
  const photo = Buffer.from('ffd8ff', 'hex');
  const result = await identifyPlant(photo, 'image/jpeg', async (url, options) => {
    const body = JSON.parse(options.body);
    const images = body.input[0].content.filter(item => item.type === 'input_image');
    assert.equal(images.length, 1);
    assert.equal(images[0].image_url, 'data:image/jpeg;base64,/9j/');
    assert.equal(body.store, false);
    return Response.json({
      status: 'completed',
      output: [{ type: 'message', role: 'assistant', content: [{ type: 'output_text', text: 'Possible pothos.' }] }]
    });
  });
  assert.equal(result, 'Possible pothos.');
});
