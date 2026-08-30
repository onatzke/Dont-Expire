import type { SQLiteDatabase } from 'expo-sqlite';


const migrations: string[] = [
    `
  CREATE TABLE containers (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT NOT NULL,
    type        TEXT NOT NULL DEFAULT 'fridge',
    created_at  TEXT NOT NULL
  );

  CREATE TABLE products (
    id                INTEGER PRIMARY KEY AUTOINCREMENT,
    container_id      INTEGER NOT NULL
                      REFERENCES containers(id) ON DELETE CASCADE,
    name              TEXT,
    photo_uri         TEXT,
    added_at          TEXT NOT NULL,
    expiry_date       TEXT,
    is_opened         INTEGER NOT NULL DEFAULT 0,
    opened_at         TEXT,
    days_after_open   INTEGER,
    effective_expiry  TEXT
  );

  CREATE INDEX idx_products_expiry
    ON products (container_id, effective_expiry);
  `,
];

export async function migrate(db: SQLiteDatabase): Promise<void> {
    // SQLite disables foreign keys by default, which would silently break
    // ON DELETE CASCADE. This has to be set per connection, not per database.
    await db.execAsync('PRAGMA foreign_keys = ON;');
    await db.execAsync('PRAGMA journal_mode = WAL;');

    const row = await db.getFirstAsync<{ user_version: number }>(
        'PRAGMA user_version'
    );
    let version = row?.user_version ?? 0;

    for (let i = version; i < migrations.length; i++) {
        await db.withTransactionAsync(async () => {
            await db.execAsync(migrations[i]);
        });
        version = i + 1;
        await db.execAsync(`PRAGMA user_version = ${version}`);
    }
}

export const DATABASE_NAME = 'dont-expire.db';