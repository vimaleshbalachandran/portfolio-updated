let storePromise = null;
let activeStore = null;

async function getStore() {
  if (activeStore) return activeStore;
  if (!storePromise) {
    storePromise = (async () => {
      const dbUrl = (process.env.DATABASE_URL || '').trim();
      let store;
      if (dbUrl) {
        const { createPostgresStore } = await import('./dbPg.js');
        store = createPostgresStore(dbUrl);
      } else {
        const { createSqliteStore } = await import('./dbSqlite.js');
        store = createSqliteStore();
      }
      await store.init();
      activeStore = store;
      return store;
    })();
  }
  return storePromise;
}

export async function initDb() {
  return getStore();
}

export function getDbType() {
  if (activeStore) return activeStore.type;
  return (process.env.DATABASE_URL || '').trim() ? 'postgres' : 'sqlite';
}

export function getDbInfo() {
  if (activeStore) return activeStore.info;
  return (process.env.DATABASE_URL || '').trim() ? 'PostgreSQL (DATABASE_URL)' : 'SQLite';
}

export async function bumpVersion() {
  return (await getStore()).bumpVersion();
}

export async function getVersion() {
  return (await getStore()).getVersion();
}

export async function getProfile() {
  return (await getStore()).getProfile();
}

export async function updateProfile(patch) {
  return (await getStore()).updateProfile(patch);
}

export async function listProjects(opts) {
  return (await getStore()).listProjects(opts);
}

export async function createProject(payload) {
  return (await getStore()).createProject(payload);
}

export async function updateProject(id, payload) {
  return (await getStore()).updateProject(id, payload);
}

export async function deleteProject(id) {
  return (await getStore()).deleteProject(id);
}

export async function listEvents(opts) {
  return (await getStore()).listEvents(opts);
}

export async function createEvent(payload) {
  return (await getStore()).createEvent(payload);
}

export async function updateEvent(id, payload) {
  return (await getStore()).updateEvent(id, payload);
}

export async function deleteEvent(id) {
  return (await getStore()).deleteEvent(id);
}

export async function createInquiry(payload) {
  return (await getStore()).createInquiry(payload);
}

export async function listInquiries() {
  return (await getStore()).listInquiries();
}

export async function deleteInquiry(id) {
  return (await getStore()).deleteInquiry(id);
}

export async function getAuthSecurity() {
  return (await getStore()).getAuthSecurity();
}

export async function savePrivateCredentials(payload) {
  return (await getStore()).savePrivateCredentials(payload);
}

export async function updateRecoveryTargets(payload) {
  return (await getStore()).updateRecoveryTargets(payload);
}

export async function getLatestOtpChallenge() {
  return (await getStore()).getLatestOtpChallenge();
}

export async function createOtpChallenge(payload) {
  return (await getStore()).createOtpChallenge(payload);
}

export async function getOtpChallenge(id) {
  return (await getStore()).getOtpChallenge(id);
}

export async function incrementOtpAttempts(id) {
  return (await getStore()).incrementOtpAttempts(id);
}

export async function consumeOtpChallenge(id) {
  return (await getStore()).consumeOtpChallenge(id);
}
