import { spawn } from 'node:child_process';
import path from 'node:path';

const rootDir = process.cwd();
const serverProc = spawn(process.execPath, [path.join(rootDir, 'server', 'index.js')], {
  stdio: 'inherit',
  env: process.env,
});

const viteBin = path.join(rootDir, 'node_modules', 'vite', 'bin', 'vite.js');
const viteProc = spawn(process.execPath, [viteBin], {
  stdio: 'inherit',
  env: process.env,
});

function shutdown(signal) {
  serverProc.kill(signal);
  viteProc.kill(signal);
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
serverProc.on('exit', (code) => {
  if (code && code !== 0) {
    viteProc.kill();
    process.exit(code);
  }
});
viteProc.on('exit', (code) => {
  if (code && code !== 0) {
    serverProc.kill();
    process.exit(code);
  }
});
