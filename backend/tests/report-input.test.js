const runNodeSuite = require('./run-node-suite.cjs');

test('report input checks pass', async () => {
  await runNodeSuite('report-input.node.cjs');
});
