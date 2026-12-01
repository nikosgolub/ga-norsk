// AI worker guard (owner 1.12): initData signed with the bot token passes, forged / stale / unsigned does not. Pure function test, no browser.
const crypto = require('crypto');
(async () => {
  const { verifyInit } = await import('../../worker/ai/index.js');
  let bad = 0; const ok = (n, c) => { if(!c) bad++; console.log((c ? 'PASS ' : 'FAIL ') + n); };
  const TOKEN = '123456:TEST-token', now = Math.floor(Date.now() / 1000);
  const sign = (fields, token = TOKEN) => {
    const check = Object.entries(fields).map(([k, v]) => k + '=' + v).sort().join('\n');
    const secret = crypto.createHmac('sha256', 'WebAppData').update(token).digest();
    return new URLSearchParams({ ...fields, hash: crypto.createHmac('sha256', secret).update(check).digest('hex') }).toString();
  };
  const f = { auth_date: String(now - 60), query_id: 'AAE', user: JSON.stringify({ id: 42, first_name: 'Тест' }), signature: 'x' };
  ok('valid initData → user id', await verifyInit(sign(f), [TOKEN]) === '42');
  ok('second (old bot) token also accepted', await verifyInit(sign(f, 'old:tok'), [TOKEN, 'old:tok']) === '42');
  ok('wrong token → rejected', await verifyInit(sign(f, 'other:tok'), [TOKEN]) === null);
  ok('tampered user → rejected', await verifyInit(sign(f).replace('%2242%22', '%2243%22').replace('42', '43'), [TOKEN]) === null);
  ok('stale (8 days) → rejected', await verifyInit(sign({ ...f, auth_date: String(now - 8 * 86400) }), [TOKEN]) === null);
  ok('empty / no hash → rejected', await verifyInit('', [TOKEN]) === null && await verifyInit('user=%7B%22id%22%3A1%7D', [TOKEN]) === null);
  ok('missing token secret → rejected', await verifyInit(sign(f), [undefined]) === null);
  console.log(bad ? 'SOME FAILED' : 'PASS aiguard: no page errors'); process.exit(bad ? 1 : 0);
})();
