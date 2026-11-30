#!/usr/bin/env node
import { check } from '@docdrift/core';

const root = process.cwd();
const result = check({ root });
console.log(`docdrift: ${result.findings.length} finding(s)`);
