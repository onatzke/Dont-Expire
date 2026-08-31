import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { ProductForm } from '@/components/ProductForm';
import { createProduct } from '@/db/products';
import type { ProductDraft } from '@/domain/types';

export default function NewProductScreen() {
    const { containerId } = useLocalSearchParams<{ containerId: string }>();
    const db = useSQLiteContext();
    const router = useRouter();

    const handleSubmit = async (draft: ProductDraft) => {
        await createProduct(db, draft);
        router.back();
    };

    return (
        <>
            <Stack.Screen options={{ title: 'New product' }} />
            <ProductForm
                containerId={Number(containerId)}
                submitLabel="Add to fridge"
                onSubmit={handleSubmit}
            />
        </>
    );
}