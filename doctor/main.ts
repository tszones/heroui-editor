#!/usr/bin/env node
import { run } from './cli.ts';

const { code, output } = run(process.argv.slice(2), process.env);
process.stdout.write(`${output}\n`);
process.exitCode = code;
