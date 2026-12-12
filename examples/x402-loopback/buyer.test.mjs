import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { purchase } from './buyer.mjs';
import { demo } from './demo.mjs';
import { createLocalChain } from './chain/index.mjs';
import { createServer } from './server/index.mjs';

test('discovery, approved transfer, matching receipt and one execution on retry', async () => {
  const result = await demo();
  assert.equal(result.offer_atomic, result.receipt_atomic);
  assert.equal(result.merchant_atomic, result.receipt_atomic);
  assert.equal(result.gross_atomic, result.offer_atomic);
});

test('the buyer rejects excess price and declined terms before signing', async (t) => {
  const chain = await createLocalChain();
  t.after(() => chain.close());
  const server = createServer({
    chain,
    merchantId: 'local',
    resource: '/report',
    amount: '500',
    serve: async () => ({ data: 'example' }),
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const before = await chain.balances();
  let calls = 0;
  const signer = {
    address: chain.payer.address,
    signTypedData: async () => {
      calls++;
      throw Error('unexpected signing');
    },
  };
  const opts = {
    url: 'http://127.0.0.1:' + server.address().port + '/report',
    signer,
    payTo: chain.merchant,
    asset: chain.asset,
    network: chain.network,
    ...chain.extra,
  };
  await assert.rejects(purchase({ ...opts, budgetAtomic: '499', approveOffer: () => true }), /offer exceeds/);
  await assert.rejects(
    purchase({ ...opts, budgetAtomic: '500', approveOffer: () => false }),
    /offer exceeds/,
  );
  assert.equal(calls, 0);
  assert.deepEqual(await chain.balances(), before);
});

test('a lost settlement result is reconciled with the original buyer authorization', async (t) => {
  const chain = await createLocalChain();
  t.after(() => chain.close());
  let broadcasts = 0,
    signatures = 0,
    executions = 0;
  const server = createServer({
    chain: {
      ...chain,
      async settle(...args) {
        broadcasts++;
        await chain.settle(...args);
        throw Error('result lost');
      },
    },
    merchantId: 'local',
    resource: '/report',
    amount: '500',
    serve: async () => ({ execution: ++executions }),
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const before = await chain.balances();
  const signer = {
    address: chain.payer.address,
    signTypedData: async (data) => {
      signatures++;
      return chain.payer.signTypedData(data);
    },
  };
  const error = await purchase({
    url: 'http://127.0.0.1:' + server.address().port + '/report',
    signer,
    payTo: chain.merchant,
    asset: chain.asset,
    network: chain.network,
    ...chain.extra,
    budgetAtomic: '500',
    approveOffer: (p) => p.amount === '500',
  }).catch((e) => e);
  assert.equal(typeof error.reconcile, 'function');
  const recovered = await error.reconcile();
  assert.deepEqual(recovered.statuses, [402, 503, 200]);
  assert.deepEqual(JSON.parse(recovered.body), { execution: 1 });
  const proof = await chain.reconcile(recovered.settlement.transaction);
  assert.equal(proof.amount, '500');
  assert.deepEqual([broadcasts, signatures, executions], [1, 1, 1]);
  const after = await chain.balances();
  assert.equal(BigInt(before.payer) - BigInt(after.payer), 500n);
  assert.equal(BigInt(after.merchant) - BigInt(before.merchant), 500n);
});
