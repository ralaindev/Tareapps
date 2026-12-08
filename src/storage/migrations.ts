import type { SQLiteDatabase } from 'expo-sqlite';

export const DATABASE_VERSION = 4;

export async function migrateDatabase(database: SQLiteDatabase): Promise<void> {
  // Schema changes and their version are committed (or rolled back) together.
  await database.withTransactionAsync(async () => {
    const row = await database.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
    const version = row?.user_version ?? 0;
    if (version > DATABASE_VERSION) {
      throw new Error('La base de datos pertenece a una versión más reciente.');
    }
    if (version < 1) {
      await database.execAsync(`
        CREATE TABLE tasks (
          id TEXT PRIMARY KEY NOT NULL,
          title TEXT NOT NULL CHECK(length(trim(title)) BETWEEN 1 AND 120),
          description TEXT NOT NULL CHECK(length(description) <= 2000),
          status TEXT NOT NULL CHECK(status IN ('pending', 'in_progress', 'done')),
          createdAt INTEGER NOT NULL,
          updatedAt INTEGER NOT NULL,
          columnEnteredAt INTEGER NOT NULL
        );
        CREATE INDEX tasks_column_order ON tasks(columnEnteredAt DESC, id ASC);
        PRAGMA user_version = 1;
      `);
    }
    if (version < 2) {
      await database.execAsync(`
        CREATE TABLE preferences (
          key TEXT PRIMARY KEY NOT NULL,
          value TEXT NOT NULL
        );
        PRAGMA user_version = 2;
      `);
    }
    const columns = version === 3 ? await database.getAllAsync<{ name: string }>('PRAGMA table_info(tasks)') : [];
    const hasDeadline = columns.some(column => column.name === 'deadline');
    const hasArchive = columns.some(column => column.name === 'archivedAt');
    if (version === 3 && !hasArchive && !hasDeadline) throw new Error('No se reconoce el esquema local v3.');
    if (version < 3 || (version === 3 && !hasArchive)) {
      await database.execAsync(`
        ALTER TABLE tasks ADD COLUMN archivedAt INTEGER
          CHECK(archivedAt IS NULL OR (status = 'done' AND typeof(archivedAt) = 'integer' AND archivedAt >= 0));
        CREATE INDEX tasks_archive_order ON tasks(archivedAt DESC, id ASC) WHERE archivedAt IS NOT NULL;
        PRAGMA user_version = 3;
      `);
    }
    if (version < 4) {
      if (!hasDeadline) await database.execAsync('ALTER TABLE tasks ADD COLUMN deadline TEXT;');
      await database.execAsync('PRAGMA user_version = 4;');
    }
  });
}
