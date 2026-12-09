const runNodeSuite = require('./run-node-suite.cjs');

test('meeting input checks pass', async () => {
  await runNodeSuite('meeting-input.node.cjs');
});
