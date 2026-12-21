import assert from 'node:assert/strict';
import { resetAdminPassword } from '../scripts/reset-production-admin-password.js';

const run = async () => {
  let connectedUri = null;
  let disconnected = false;
  const mockConnect = async (uri) => {
    connectedUri = uri;
  };
  const mockDisconnect = async () => {
    disconnected = true;
  };

  // 1. Missing MONGODB_URI
  await assert.rejects(
    () =>
      resetAdminPassword({
        envVars: { MONGODB_URI: '' },
        email: 'admin@learnova.edu',
        password: 'NewAdminPassword1!',
        connectFn: mockConnect,
        disconnectFn: mockDisconnect,
      }),
    /MONGODB_URI is required/
  );
  console.log('1. Missing MONGODB_URI rejected: PASS');

  // 2. DEMO_SERVICE=true rejected
  await assert.rejects(
    () =>
      resetAdminPassword({
        envVars: { MONGODB_URI: 'mongodb://prod', DEMO_SERVICE: 'true' },
        email: 'admin@learnova.edu',
        password: 'NewAdminPassword1!',
        connectFn: mockConnect,
        disconnectFn: mockDisconnect,
      }),
    /DEMO_SERVICE/
  );
  console.log('2. DEMO_SERVICE=true rejected: PASS');

  // 3. Invalid password rejected
  await assert.rejects(
    () =>
      resetAdminPassword({
        envVars: { MONGODB_URI: 'mongodb://prod' },
        email: 'admin@learnova.edu',
        password: 'weak',
        connectFn: mockConnect,
        disconnectFn: mockDisconnect,
      }),
    /Password must be at least 8 characters/
  );
  console.log('3. Invalid password rejected: PASS');

  // 4. Missing admin account rejected & disconnects cleanly
  disconnected = false;
  await assert.rejects(
    () =>
      resetAdminPassword({
        envVars: { MONGODB_URI: 'mongodb://prod' },
        email: 'missing@learnova.edu',
        password: 'NewAdminPassword1!',
        userModel: { findOne: async () => null },
        connectFn: mockConnect,
        disconnectFn: mockDisconnect,
      }),
    /No active admin account found/
  );
  assert.equal(disconnected, true);
  console.log('4. Missing admin account rejected & disconnected cleanly: PASS');

  // 5. Successful password reset
  disconnected = false;
  let saved = false;
  const mockAdmin = {
    email: 'admin@learnova.edu',
    role: 'admin',
    passwordHash: 'old-hash',
    save: async () => {
      saved = true;
    },
  };

  const result = await resetAdminPassword({
    envVars: { MONGODB_URI: 'mongodb://prod-atlas-cluster/ai_lms' },
    email: 'admin@learnova.edu',
    password: 'NewAdminPassword1!',
    userModel: { findOne: async () => mockAdmin },
    connectFn: mockConnect,
    disconnectFn: mockDisconnect,
  });

  assert.equal(connectedUri, 'mongodb://prod-atlas-cluster/ai_lms');
  assert.equal(saved, true);
  assert.equal(disconnected, true);
  assert.equal(result.email, 'admin@learnova.edu');
  assert.notEqual(mockAdmin.passwordHash, 'old-hash');
  assert.notEqual(mockAdmin.passwordHash, 'NewAdminPassword1!');
  console.log('5. Successful admin password reset & clean disconnect: PASS');
};

run().catch((err) => {
  console.error('Admin password reset test FAILED:', err);
  process.exit(1);
});
