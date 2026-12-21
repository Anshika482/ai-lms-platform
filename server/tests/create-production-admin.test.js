import assert from 'node:assert/strict';
import { provisionAdmin } from '../scripts/create-production-admin.js';

const run = async () => {
  let connectedUri = null;
  let disconnected = false;
  const mockConnect = async (uri) => {
    connectedUri = uri;
  };
  const mockDisconnect = async () => {
    disconnected = true;
  };

  // 1. Missing production URI
  await assert.rejects(
    () =>
      provisionAdmin({
        envVars: { MONGODB_URI: '' },
        email: 'admin@learnova.edu',
        password: 'AdminPassword1!',
        connectFn: mockConnect,
        disconnectFn: mockDisconnect,
      }),
    /MONGODB_URI is required/
  );
  console.log('1. Missing MONGODB_URI rejected: PASS');

  // 2. Demo service rejection
  await assert.rejects(
    () =>
      provisionAdmin({
        envVars: { MONGODB_URI: 'mongodb://prod', DEMO_SERVICE: 'true' },
        email: 'admin@learnova.edu',
        password: 'AdminPassword1!',
        connectFn: mockConnect,
        disconnectFn: mockDisconnect,
      }),
    /DEMO_SERVICE/
  );
  console.log('2. DEMO_SERVICE=true rejected: PASS');

  // 3. Invalid password rejected
  await assert.rejects(
    () =>
      provisionAdmin({
        envVars: { MONGODB_URI: 'mongodb://prod' },
        email: 'admin@learnova.edu',
        password: 'weak',
        connectFn: mockConnect,
        disconnectFn: mockDisconnect,
      }),
    /Password must be at least 8 characters/
  );
  console.log('3. Invalid password rejected: PASS');

  // 4. Existing email rejected
  await assert.rejects(
    () =>
      provisionAdmin({
        envVars: { MONGODB_URI: 'mongodb://prod' },
        email: 'admin@learnova.edu',
        password: 'AdminPassword1!',
        userModel: { findOne: async () => ({ email: 'admin@learnova.edu' }) },
        connectFn: mockConnect,
        disconnectFn: mockDisconnect,
      }),
    /already exists/
  );
  console.log('4. Existing email rejected: PASS');

  // 5. Successful admin creation
  disconnected = false;
  let createdPayload = null;
  const result = await provisionAdmin({
    envVars: { MONGODB_URI: 'mongodb://prod-atlas-cluster/ai_lms' },
    name: 'Production Admin',
    email: 'admin@learnova.edu',
    password: 'AdminPassword1!',
    userModel: {
      findOne: async () => null,
      create: async (doc) => {
        createdPayload = doc;
        return { _id: 'mock-id-1', ...doc };
      },
    },
    connectFn: mockConnect,
    disconnectFn: mockDisconnect,
  });

  assert.equal(connectedUri, 'mongodb://prod-atlas-cluster/ai_lms');
  assert.equal(disconnected, true);
  assert.equal(result.email, 'admin@learnova.edu');
  assert.equal(createdPayload.role, 'admin');
  assert.equal(createdPayload.approvalStatus, 'approved');
  assert.ok(createdPayload.passwordHash && createdPayload.passwordHash !== 'AdminPassword1!');
  console.log('5. Successful production admin creation & clean disconnect: PASS');
};

run().catch((err) => {
  console.error('Admin provisioning test FAILED:', err);
  process.exit(1);
});
