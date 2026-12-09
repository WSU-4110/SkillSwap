const runNodeSuite = require('./run-node-suite.cjs');

test('admin input checks pass', async () => {
  await runNodeSuite('admin-input.node.cjs');
});
