import { spawnSync } from 'node:child_process';

function run(command: string, args: string[]) {
  const result = spawnSync(command, args, { stdio: 'inherit', env: process.env });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

process.env['MIDNIGHT_NETWORK'] = process.env['MIDNIGHT_NETWORK'] ?? 'local';
run('npm', ['run', 'compile']);
run('npm', ['run', 'env:up']);
run('npm', ['run', 'wait:dust']);
run('npx', ['mnkit', 'deploy']);
run('npm', ['run', 'upload']);
run('npm', ['run', 'mint', '--', '--to', `secret:${'11'.repeat(32)}`]);
run('npm', ['run', 'read-art']);
