import { namePagesInErrors } from '../site/lib/recipe-errors.ts';
import { runBun } from './run-bun.ts';

/**
 * Runs the type check script written after it. For an error in a recipe it also
 * prints the page that shows the code:
 * `bun scripts/check-types.ts ../../.harness/scripts/typecheck.ts tsc --noEmit`.
 */
const args = process.argv.slice(2);
if (args.length === 0)
  throw new Error('usage: bun scripts/check-types.ts <script> tsc --noEmit');

type Failure = { stdout?: string; stderr?: string; message?: string };

try {
  await runBun(process.cwd(), ...args, '--pretty', 'false');
} catch (error) {
  const { stdout, stderr, message } = error as Failure;
  process.stdout.write(
    namePagesInErrors(stdout || message || 'The type check failed.\n')
  );
  process.stderr.write(stderr ?? '');
  process.exitCode = 1;
}
