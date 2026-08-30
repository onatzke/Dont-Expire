import type { SQLiteDatabase } from 'expo-sqlite';
import { computeEffectiveExpiry, today } from '@/domain/expiry';
import type { Product, ProductDraft } from '@/domain/types';

type ProductRow = {
    id: number;
    container_id: number;
    name: string | null;
    photo_uri: string | null;
    added_at: string;
    expiry_date: string | null;
    is_opened: number;
    opened_at: string | null;
    days_after_open: number | null;
    effective_expiry: string | null;
};

function toProduct(row: ProductRow): Product {
    return {
        id: row.id,
        containerId: row.container_id,
        name: row.name,
        photoUri: row.photo_uri,
        addedAt: row.added_at,
        expiryDate: row.expiry_date,
        isOpened: row.is_opened === 1, // SQLite has no boolean type
        openedAt: row.opened_at,
        daysAfterOpen: row.days_after_open,
        effectiveExpiry: row.effective_expiry,
    };
}

const SELECT_COLUMNS = `
  id, container_id, name, photo_uri, added_at,
  expiry_date, is_opened, opened_at, days_after_open, effective_expiry
`;


export async function listProducts(
    db: SQLiteDatabase,
    containerId: number
): Promise<Product[]> {
    const rows = await db.getAllAsync<ProductRow>(
        `SELECT ${SELECT_COLUMNS}
     FROM products
     WHERE container_id = ?
     ORDER BY effective_expiry IS NULL, effective_expiry ASC, id DESC`,
        containerId
    );
    return rows.map(toProduct);
}

export async function getProduct(
    db: SQLiteDatabase,
    id: number
): Promise<Product | null> {
    const row = await db.getFirstAsync<ProductRow>(
        `SELECT ${SELECT_COLUMNS} FROM products WHERE id = ?`,
        id
    );
    return row ? toProduct(row) : null;
}

export async function createProduct(
    db: SQLiteDatabase,
    draft: ProductDraft
): Promise<number> {
    const effectiveExpiry = computeEffectiveExpiry(draft);

    const result = await db.runAsync(
        `INSERT INTO products
       (container_id, name, photo_uri, added_at, expiry_date,
        is_opened, opened_at, days_after_open, effective_expiry)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        draft.containerId,
        draft.name?.trim() || null,
        draft.photoUri,
        draft.addedAt,
        draft.expiryDate,
        draft.isOpened ? 1 : 0,
        draft.openedAt,
        draft.daysAfterOpen,
        effectiveExpiry
    );
    return result.lastInsertRowId;
}

export async function updateProduct(
    db: SQLiteDatabase,
    id: number,
    draft: ProductDraft
): Promise<void> {
    const effectiveExpiry = computeEffectiveExpiry(draft);

    await db.runAsync(
        `UPDATE products SET
       name = ?, photo_uri = ?, expiry_date = ?,
       is_opened = ?, opened_at = ?, days_after_open = ?,
       effective_expiry = ?
     WHERE id = ?`,
        draft.name?.trim() || null,
        draft.photoUri,
        draft.expiryDate,
        draft.isOpened ? 1 : 0,
        draft.openedAt,
        draft.daysAfterOpen,
        effectiveExpiry,
        id
    );
}


export async function markOpened(
    db: SQLiteDatabase,
    id: number,
    daysAfterOpen: number,
    openedAt: string = today()
): Promise<void> {
    const product = await getProduct(db, id);
    if (!product) return;

    const effectiveExpiry = computeEffectiveExpiry({
        expiryDate: product.expiryDate,
        isOpened: true,
        openedAt,
        daysAfterOpen,
    });

    await db.runAsync(
        `UPDATE products SET
       is_opened = 1, opened_at = ?, days_after_open = ?, effective_expiry = ?
     WHERE id = ?`,
        openedAt,
        daysAfterOpen,
        effectiveExpiry,
        id
    );
}


export async function deleteProduct(
    db: SQLiteDatabase,
    id: number
): Promise<string | null> {
    const product = await getProduct(db, id);
    await db.runAsync('DELETE FROM products WHERE id = ?', id);
    return product?.photoUri ?? null;
}

export async function listPhotoUris(
    db: SQLiteDatabase,
    containerId: number
): Promise<string[]> {
    const rows = await db.getAllAsync<{ photo_uri: string }>(
        'SELECT photo_uri FROM products WHERE container_id = ? AND photo_uri IS NOT NULL',
        containerId
    );
    return rows.map((r) => r.photo_uri);
}