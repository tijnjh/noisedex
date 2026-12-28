-- the last itunes answer for each artist: brotli compressed json, and the unix time in ms when it was saved
CREATE TABLE artists (
  id INTEGER PRIMARY KEY,
  data BLOB NOT NULL,
  saved_at INTEGER NOT NULL
);
