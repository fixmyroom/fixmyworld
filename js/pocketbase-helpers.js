/* ================================
   PocketBase Data Helpers
================================== */

// Fetch all records from a collection safely
async function fetchRecords(collectionName, filter = '', expand = '') {
  if (!window.pb) {
    console.error('PocketBase client not found!');
    return [];
  }

  try {
    const result = await pb.collection(collectionName).getFullList({
      filter,
      expand,
      sort: '-created',
    });
    return result;
  } catch (err) {
    console.error(`Failed to fetch ${collectionName}:`, err.message);
    return [];
  }
}

// Fetch a single record by ID
async function fetchRecordById(collectionName, id, expand = '') {
  if (!window.pb) {
    console.error('PocketBase client not found!');
    return null;
  }

  try {
    const record = await pb.collection(collectionName).getOne(id, { expand });
    return record;
  } catch (err) {
    console.error(`Failed to fetch ${collectionName} record ${id}:`, err.message);
    return null;
  }
}

// Create a new record in any collection
async function createRecord(collectionName, data = {}) {
  if (!window.pb) {
    console.error('PocketBase client not found!');
    return null;
  }

  try {
    const record = await pb.collection(collectionName).create(data);
    console.log(`Created record in ${collectionName}:`, record);
    return record;
  } catch (err) {
    console.error(`Failed to create record in ${collectionName}:`, err.message);
    return null;
  }
}

// Update a record by ID
async function updateRecord(collectionName, id, data = {}) {
  if (!window.pb) {
    console.error('PocketBase client not found!');
    return null;
  }

  try {
    const record = await pb.collection(collectionName).update(id, data);
    console.log(`Updated record ${id} in ${collectionName}:`, record);
    return record;
  } catch (err) {
    console.error(`Failed to update record ${id} in ${collectionName}:`, err.message);
    return null;
  }
}

// Delete a record by ID
async function deleteRecord(collectionName, id) {
  if (!window.pb) {
    console.error('PocketBase client not found!');
    return false;
  }

  try {
    await pb.collection(collectionName).delete(id);
    console.log(`Deleted record ${id} from ${collectionName}`);
    return true;
  } catch (err) {
    console.error(`Failed to delete record ${id} from ${collectionName}:`, err.message);
    return false;
  }
}

/* ================================
   Usage Examples / Test
================================== */
async function testHelpers() {
  const users = await fetchRecords('user_profiles');
  console.log('Users:', users);

  if (!users.length) return console.warn('No users found for test.');

  const newRequest = await createRecord('rehab_requests', {
    user_profile: users[0].id,
    request_title: 'Test Request',
    description: 'This is a test request',
    status: 'Pending',
    request_date: new Date().toISOString(),
    completed: false
  });

  console.log('New Rehab Request:', newRequest);

  // Optional: Fetch single record
  if (newRequest?.id) {
    const fetched = await fetchRecordById('rehab_requests', newRequest.id);
    console.log('Fetched Request:', fetched);
  }
}

// Run test only if on local/testing environment
if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
  testHelpers();
}
