const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const path = require('node:path');

const run = promisify(execFile);

// Run the native test file to completion inside the repository's Jest job.
module.exports = async function runNodeSuite(filename) {
  const { stdout, stderr } = await run(process.execPath, [
    '--test', path.join(__dirname, filename)
  ]).catch(error => {
    throw new Error([error.message, error.stdout, error.stderr].join('\n'));
  });
  return { stdout, stderr };
};
