const runNodeSuite = require('./run-node-suite.cjs');

test('session lifetime checks pass', async () => {
  await runNodeSuite('session-lifetime.node.cjs');
});
