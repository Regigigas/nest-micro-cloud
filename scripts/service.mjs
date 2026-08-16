import { spawnSync } from 'node:child_process';

const services = new Set(['gateway', 'auth-service', 'user-service', 'example-service']);
const [action, service] = process.argv.slice(2);

if (!services.has(service)) {
  console.error(`Service must be one of: ${[...services].join(', ')}`);
  process.exit(1);
}

const commands = {
  build: ['compose', 'build', service],
  up: ['compose', 'up', '-d', '--build', service],
  restart: ['compose', 'restart', service],
};

if (!(action in commands)) {
  console.error('Action must be one of: build, up, restart');
  process.exit(1);
}

const result = spawnSync('docker', commands[action], { stdio: 'inherit', shell: process.platform === 'win32' });
process.exit(result.status ?? 1);
