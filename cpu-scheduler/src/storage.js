// ============================================================
//  storage.js  —  MongoDB-Style Document Store
//
//  This module simulates a MongoDB collection using the browser's
//  localStorage API. It exposes a `mongoDB` object with methods
//  that mirror real Mongoose/MongoDB operations:
//    insertOne, find, findById, deleteOne, drop, count
//
//  All data is serialised as JSON and stored under a single
//  localStorage key defined by COLLECTION_KEY.
//
//  No server, no Node.js, and no network calls are required.
// ============================================================

// ── Collection key ────────────────────────────────────────────
// This is the localStorage key under which all simulation
// documents are stored as a JSON-serialised array.
const COLLECTION_KEY = "schedviz__simulations";

// ── Maximum number of documents kept in the collection ───────
// Oldest documents are trimmed when this limit is exceeded.
const MAX_DOCUMENTS = 30;

// ── Private helper: Read all documents from localStorage ─────
// Returns a parsed array of document objects.
// Returns an empty array if the key doesn't exist or JSON fails.
function _loadAll() {
  try {
    // Retrieve raw JSON string from localStorage
    const raw = localStorage.getItem(COLLECTION_KEY);
    // Parse and return the array, or an empty array if nothing stored
    return JSON.parse(raw || "[]");
  } catch (error) {
    // JSON.parse can throw on malformed data — return empty collection
    console.warn("storage.js: Failed to parse stored data.", error);
    return [];
  }
}

// ── Private helper: Write all documents to localStorage ──────
// Serialises the documents array as JSON and persists it.
function _saveAll(docs) {
  // Convert the JavaScript array to a JSON string and store it
  localStorage.setItem(COLLECTION_KEY, JSON.stringify(docs));
}

// ── Private helper: Generate a unique document ID ────────────
// Combines a timestamp (base-36) with random characters to
// produce a short, unique string resembling a MongoDB ObjectId.
function _generateId() {
  const timePart   = Date.now().toString(36);          // e.g. "lrpzs8g"
  const randomPart = Math.random().toString(36).slice(2, 8); // e.g. "k4xz9a"
  return timePart + randomPart;                        // e.g. "lrpzs8gk4xz9a"
}

// ── Public MongoDB-Style Interface ───────────────────────────
// Export a single object that mimics the MongoDB collection API.
export const mongoDB = {

  // ── INSERT ONE ──────────────────────────────────────────────
  // Inserts a new document into the collection.
  // Automatically adds _id and createdAt fields (like MongoDB does).
  // Returns the saved document with its generated _id.
  // Trims collection to MAX_DOCUMENTS after insertion.
  insertOne(doc) {
    // Load current documents from localStorage
    const docs = _loadAll();

    // Build the full document — merge caller's data with auto-generated fields
    const record = {
      _id:       _generateId(),           // Unique identifier (like MongoDB ObjectId)
      createdAt: new Date().toISOString(), // ISO timestamp (like MongoDB timestamps: true)
      ...doc,                              // Spread caller-provided fields last
    };

    // Insert at the beginning (index 0) so newest docs appear first
    docs.unshift(record);

    // Enforce maximum document cap — remove oldest documents if over limit
    if (docs.length > MAX_DOCUMENTS) {
      docs.length = MAX_DOCUMENTS; // Truncate array in-place
    }

    // Persist the updated collection back to localStorage
    _saveAll(docs);

    // Return the saved document (same pattern as MongoDB's insertOne result)
    return record;
  },

  // ── FIND ────────────────────────────────────────────────────
  // Returns all documents in the collection.
  // Documents are already stored newest-first (by insertOne design).
  // Equivalent to: db.collection.find({}) in MongoDB.
  find() {
    return _loadAll(); // Load and return the full document array
  },

  // ── FIND BY ID ──────────────────────────────────────────────
  // Finds and returns a single document by its _id field.
  // Returns null if no matching document is found.
  // Equivalent to: db.collection.findOne({ _id: id })
  findById(id) {
    const docs = _loadAll();                        // Load all documents
    return docs.find(doc => doc._id === id) || null; // Return match or null
  },

  // ── DELETE ONE ──────────────────────────────────────────────
  // Removes a single document from the collection by _id.
  // Returns true on success.
  // Equivalent to: db.collection.deleteOne({ _id: id })
  deleteOne(id) {
    const docs = _loadAll();                       // Load all documents
    const filtered = docs.filter(doc => doc._id !== id); // Exclude target
    _saveAll(filtered);                            // Save filtered collection
    return true;
  },

  // ── DROP ────────────────────────────────────────────────────
  // Completely removes the collection from localStorage.
  // All documents are permanently deleted.
  // Equivalent to: db.collection.drop()
  drop() {
    localStorage.removeItem(COLLECTION_KEY); // Remove the key entirely
    return true;
  },

  // ── COUNT ───────────────────────────────────────────────────
  // Returns the number of documents currently in the collection.
  // Equivalent to: db.collection.countDocuments()
  count() {
    return _loadAll().length; // Load all docs and return array length
  },
};
