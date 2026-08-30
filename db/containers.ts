import type { SQLiteDatabase } from 'expo-sqlite';
import { today } from '@/domain/expiry';
import type { Container, ContainerType } from '@/domain/types';

export type ContainerSummary = Container & {
    productCount: number;
    soonestExpiry: string | null;
};

type ContainerRow = {
    id: number;
    name: string;
    type: ContainerType;
    created_at: string;
    product_count: number;
    soonest_expiry: string | null;
};

function toSummary(row: ContainerRow): ContainerSummary {
    return {
        id: row.id,
        name: row.name,
        type: row.type,
        createdAt: row.created_at,
        productCount: row.product_count,
        soonestExpiry: row.soonest_expiry,
    };
}

export async function listContainers(
    db: SQLiteDatabase
): Promise<ContainerSummary[]> {
    const rows = await db.getAllAsync<ContainerRow>(`
    SELECT
      c.id,
      c.name,
      c.type,
      c.created_at,
      COUNT(p.id)             AS product_count,
      MIN(p.effective_expiry) AS soonest_expiry
    FROM containers c
    LEFT JOIN products p ON p.container_id = c.id
    GROUP BY c.id
    ORDER BY c.id ASC
  `);
    return rows.map(toSummary);
}

export async function getContainer(
    db: SQLiteDatabase,
    id: number
): Promise<Container | null> {
    const row = await db.getFirstAsync<{
        id: number;
        name: string;
        type: ContainerType;
        created_at: string;
    }>('SELECT id, name, type, created_at FROM containers WHERE id = ?', id);

    if (!row) return null;
    return {
        id: row.id,
        name: row.name,
        type: row.type,
        createdAt: row.created_at,
    };
}

export async function createContainer(
    db: SQLiteDatabase,
    name: string,
    type: ContainerType
): Promise<number> {
    const result = await db.runAsync(
        'INSERT INTO containers (name, type, created_at) VALUES (?, ?, ?)',
        name.trim(),
        type,
        today()
    );
    return result.lastInsertRowId;
}

export async function renameContainer(
    db: SQLiteDatabase,
    id: number,
    name: string
): Promise<void> {
    await db.runAsync(
        'UPDATE containers SET name = ? WHERE id = ?',
        name.trim(),
        id
    );
}

export async function setContainerType(
    db: SQLiteDatabase,
    id: number,
    type: ContainerType
): Promise<void> {
    await db.runAsync('UPDATE containers SET type = ? WHERE id = ?', type, id);
}

export async function deleteContainer(
    db: SQLiteDatabase,
    id: number
): Promise<void> {
    await db.runAsync('DELETE FROM containers WHERE id = ?', id);
}