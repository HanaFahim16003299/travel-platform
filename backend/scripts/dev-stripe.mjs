// Starts `stripe listen` for the account of STRIPE_SECRET_KEY in .env, so the key
// and the listener can never belong to two different Stripe accounts.
//   npm run stripe:listen   the listener only
//   npm run dev:stripe      the backend (watch mode) and the listener in one terminal
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'dotenv';

// The events handled by PaymentsService.handleWebhook.
const EVENTS = ['payment_intent.succeeded', 'payment_intent.payment_failed', 'payment_intent.canceled'];

const root = join(import.meta.dirname, '..');

function fail(message) {
  console.error(`[stripe] ${message}`);
  process.exit(1);
}

// Parsed, not loaded into process.env: the backend must keep reading .env itself after each restart.
function readSettings() {
  const envFile = join(root, '.env');
  const fromFile = existsSync(envFile) ? parse(readFileSync(envFile)) : {};
  return (name) => process.env[name] ?? fromFile[name] ?? '';
}

function checkWebhookSecret(env, expected) {
  const probe = spawnSync('stripe', ['listen', '--print-secret'], { env, encoding: 'utf8' });
  if (probe.error?.code === 'ENOENT') {
    fail('Stripe CLI not found. Run `winget install --id Stripe.StripeCli`, then reopen VS Code or the terminal.');
  }
  const secret = probe.stdout?.trim() ?? '';
  if (!secret.startsWith('whsec_')) fail(`The Stripe CLI could not start. ${probe.stderr?.trim() ?? ''}`);
  if (secret !== expected) fail(`Set STRIPE_WEBHOOK_SECRET=${secret} in backend/.env, then run this again.`);
}

const setting = readSettings();
const key = setting('STRIPE_SECRET_KEY');
if (!/^(sk|rk)_test_/.test(key)) fail('STRIPE_SECRET_KEY in backend/.env must be a Stripe test key (sk_test_...).');

// The key goes through the environment, so it does not show up in the process list.
const stripeEnv = { ...process.env, STRIPE_API_KEY: key };
checkWebhookSecret(stripeEnv, setting('STRIPE_WEBHOOK_SECRET'));

const webhookUrl = `http://localhost:${setting('PORT') || 3000}/api/payments/webhook`;
const listener = spawn('stripe', ['listen', '--events', EVENTS.join(','), '--forward-to', webhookUrl], {
  env: stripeEnv,
  stdio: 'inherit',
});
listener.on('exit', (code) => {
  if (!code) return;
  console.error('[stripe] The listener stopped. New payments stay unconfirmed until you start it again.');
  process.exitCode = code;
});

if (process.argv.includes('--with-backend')) {
  const nest = join(root, 'node_modules', '@nestjs', 'cli', 'bin', 'nest.js');
  const backend = spawn(process.execPath, [nest, 'start', '--watch'], { cwd: root, stdio: 'inherit' });
  backend.on('exit', (code) => {
    listener.kill();
    if (code) process.exitCode = code;
  });
}
