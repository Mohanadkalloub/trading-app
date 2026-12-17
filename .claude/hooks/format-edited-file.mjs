// PostToolUse hook: formats the file Claude just edited so diffs stay clean.
// Reads the hook payload from stdin. Never fails the tool call.
import { execFileSync } from 'node:child_process';

let input = '';
process.stdin.on('data', (chunk) => (input += chunk));
process.stdin.on('end', () => {
  try {
    const file = JSON.parse(input)?.tool_input?.file_path;
    if (file && /\.(ts|tsx|js|mjs|json|md)$/.test(file)) {
      execFileSync('npx', ['prettier', '--write', '--log-level', 'silent', file], {
        stdio: 'ignore',
        shell: process.platform === 'win32',
      });
    }
  } catch {
    // Formatting is best-effort.
  }
});
