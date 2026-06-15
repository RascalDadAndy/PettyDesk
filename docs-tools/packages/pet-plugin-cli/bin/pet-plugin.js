#!/usr/bin/env node

const { program } = require('commander');
const path = require('path');

program
  .name('pet-plugin')
  .description('Desktop Pet Generator Plugin CLI - create, package, and sign plugins')
  .version('1.0.0');

program
  .command('init <name>')
  .description('Generate a new plugin project from template')
  .option('-d, --dir <directory>', 'Target directory', '.')
  .action(async (name, options) => {
    const init = require('../src/init');
    await init(name, options.dir);
  });

program
  .command('pack')
  .description('Package plugin into a .dpk file')
  .option('-d, --dir <directory>', 'Plugin directory', '.')
  .option('-o, --output <path>', 'Output .dpk file path')
  .option('--sign', 'Also sign the package after packing')
  .action(async (options) => {
    const pack = require('../src/pack');
    await pack(options.dir, options.output, options.sign);
  });

program
  .command('sign')
  .description('Sign a plugin manifest')
  .option('-d, --dir <directory>', 'Plugin directory', '.')
  .option('-k, --key <path>', 'Path to private key PEM file')
  .option('--generate-key', 'Generate a new RSA key pair')
  .action(async (options) => {
    const sign = require('../src/sign');
    await sign(options.dir, options.key, options.generateKey);
  });

program.parse(process.argv);
