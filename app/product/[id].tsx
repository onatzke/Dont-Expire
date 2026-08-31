import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, Text, View } from 'react-native';
import { ProductForm } from '@/components/ProductForm';
import { deleteProduct, getProduct, updateProduct } from '@/db/products';
import type { Product, ProductDraft } from '@/domain/types';
import { deletePhoto } from '@/lib/photos';
import { palette, spacing, type } from '@/theme/tokens';

export default function EditProductScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const productId = Number(id);
    const db = useSQLiteContext();
    const router = useRouter();
    const [product, setProduct] = useState<Product | null>(null);

    useEffect(() => {
        getProduct(db, productId).then(setProduct);
    }, [db, productId]);

    const handleSubmit = async (draft: ProductDraft) => {
        if (product?.photoUri && product.photoUri !== draft.photoUri) {
            deletePhoto(product.photoUri);
        }
        await updateProduct(db, productId, draft);
        router.back();
    };

    const handleDelete = () => {
        Alert.alert(product?.name?.trim() || 'This item', 'Remove it from the list?', [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Delete',
                style: 'destructive',
                onPress: async () => {
                    const uri = await deleteProduct(db, productId);
                    deletePhoto(uri);
                    router.back();
                },
            },
        ]);
    };

    if (!product) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', backgroundColor: palette.bg }}>
                <ActivityIndicator color={palette.rose} />
            </View>
        );
    }

    return (
        <>
            <Stack.Screen
                options={{
                    title: 'Edit',
                    headerRight: () => (
                        <Pressable onPress={handleDelete} hitSlop={12}>
                            <Text style={{ ...type.label, color: palette.rose }}>Delete</Text>
                        </Pressable>
                    ),
                }}
            />
            <ProductForm
                containerId={product.containerId}
                initial={product}
                submitLabel="Save changes"
                onSubmit={handleSubmit}
            />
        </>
    );
}