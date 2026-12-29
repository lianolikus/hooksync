CREATE TABLE IF NOT EXISTS user_secrets (
  owner_id TEXT NOT NULL,
  name TEXT NOT NULL CHECK (name = 'ENTRIM_API_KEY'),
  sealed TEXT NOT NULL,
  PRIMARY KEY(owner_id, name)
);
