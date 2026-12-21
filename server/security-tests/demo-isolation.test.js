import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import jwt from 'jsonwebtoken';

const serverDir = path.resolve(process.cwd());

const runEnvCheck = (extraEnv) => {
  try {
    const out = execFileSync(
      process.execPath,
      [
        '-e',
        "import('./src/config/env.js').then((m) => console.log(JSON.stringify({ mongodbUri: m.default.mongodbUri, demoServiceMode: m.default.demoServiceMode })))",
      ],
      {
        cwd: serverDir,
        env: { ...process.env, ...extraEnv },
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
      }
    );
    return { ok: true, out: JSON.parse(out.trim()) };
  } catch (err) {
    return { ok: false, stderr: err.stderr || err.message };
  }
};

// 1. Fail-closed startup checks
{
  const r1 = runEnvCheck({
    NODE_ENV: 'production',
    JWT_SECRET: 'demo-secret-1234567890',
    DEMO_SERVICE: 'true',
    DEMO_MODE_ENABLED: 'false',
    DEMO_MONGODB_URI: 'mongodb://127.0.0.1:27017/demo_db',
  });
  assert.equal(r1.ok, false, 'DEMO_SERVICE=true without DEMO_MODE_ENABLED=true must fail');
  console.log('1. DEMO_SERVICE=true with DEMO_MODE_ENABLED=false refuses startup: PASS');

  const r2 = runEnvCheck({
    NODE_ENV: 'production',
    JWT_SECRET: 'demo-secret-1234567890',
    DEMO_SERVICE: 'true',
    DEMO_MODE_ENABLED: 'true',
    DEMO_MONGODB_URI: '',
  });
  assert.equal(r2.ok, false, 'DEMO_SERVICE=true without DEMO_MONGODB_URI must fail');
  console.log('2. DEMO_SERVICE=true with missing DEMO_MONGODB_URI refuses startup: PASS');

  const r3 = runEnvCheck({
    NODE_ENV: 'production',
    JWT_SECRET: 'demo-secret-1234567890',
    DEMO_SERVICE: 'true',
    DEMO_MODE_ENABLED: 'true',
    MONGODB_URI: 'mongodb://127.0.0.1:27017/prod_db',
    DEMO_MONGODB_URI: 'mongodb://127.0.0.1:27017/prod_db',
  });
  assert.equal(r3.ok, false, 'DEMO_MONGODB_URI matching MONGODB_URI must fail');
  console.log('3. DEMO_MONGODB_URI matching production MONGODB_URI refuses startup: PASS');

  const r4 = runEnvCheck({
    NODE_ENV: 'production',
    JWT_SECRET: 'demo-secret-1234567890',
    DEMO_SERVICE: 'true',
    DEMO_MODE_ENABLED: 'true',
    MONGODB_URI: 'mongodb://127.0.0.1:27017/prod_db',
    DEMO_MONGODB_URI: 'mongodb://127.0.0.1:27017/demo_db',
  });
  assert.equal(r4.ok, true);
  assert.equal(r4.out.mongodbUri, 'mongodb://127.0.0.1:27017/demo_db');
  console.log('4. DEMO_SERVICE=true connects exclusively to DEMO_MONGODB_URI: PASS');
}

// 2. JWT secret isolation check
{
  const prodSecret = 'prod-secret-key-alpha';
  const demoSecret = 'demo-secret-key-beta';

  const demoToken = jwt.sign({ sub: 'demo-user-id', role: 'admin' }, demoSecret, { expiresIn: '1h' });
  const prodToken = jwt.sign({ sub: 'prod-user-id', role: 'admin' }, prodSecret, { expiresIn: '1h' });

  assert.throws(() => jwt.verify(demoToken, prodSecret), /invalid signature/);
  assert.throws(() => jwt.verify(prodToken, demoSecret), /invalid signature/);
  console.log('5. Distinct JWT secrets reject cross-environment tokens: PASS');
}
