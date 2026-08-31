import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ProductRow } from '@/components/ProductRow';
import { getContainer } from '@/db/containers';
import { deleteProduct, listProducts } from '@/db/products';
import type { Container, Product } from '@/domain/types';
import { deletePhoto } from '@/lib/photos';
import { layout, palette, spacing, type } from '@/theme/tokens';

export default function ContainerScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const containerId = Number(id);
    const db = useSQLiteContext();
    const router = useRouter();
    const insets = useSafeAreaInsets();

    const [container, setContainer] = useState<Container | null>(null);
    const [products, setProducts] = useState<Product[]>([]);

    const refresh = useCallback(async () => {
        const [loadedContainer, loadedProducts] = await Promise.all([
            getContainer(db, containerId),
            listProducts(db, containerId),
        ]);
        setContainer(loadedContainer);
        setProducts(loadedProducts);
    }, [db, containerId]);

    useFocusEffect(
        useCallback(() => {
            refresh();
        }, [refresh])
    );

    const confirmDelete = (product: Product) => {
        Alert.alert(product.name?.trim() || 'This item', 'Remove it from the list?', [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Delete',
                style: 'destructive',
                onPress: async () => {
                    const uri = await deleteProduct(db, product.id);
                    deletePhoto(uri);
                    refresh();
                },
            },
        ]);
    };

    const undatedIndex = products.findIndex((p) => p.effectiveExpiry === null);

    return (
        <View style={styles.screen}>
            <Stack.Screen options={{ title: container?.name ?? '' }} />

            <FlatList
                data={products}
                keyExtractor={(item) => String(item.id)}
                contentContainerStyle={styles.list}
                ListEmptyComponent={<EmptyState />}
                renderItem={({ item, index }) => (
                    <View>
                        {index === undatedIndex && index > 0 && (
                            <Text style={styles.sectionLabel}>NO DATE</Text>
                        )}
                        <ProductRow
                            product={item}
                            containerType={container?.type ?? 'fridge'}
                            onPress={() => router.push(`/product/${item.id}`)}
                            onLongPress={() => confirmDelete(item)}
                        />
                    </View>
                )}
            />

            <View style={[styles.bar, { paddingBottom: insets.bottom + spacing.md }]}>
                <Pressable
                    hitSlop={12}
                    onPress={() =>
                        router.push({
                            pathname: '/product/new',
                            params: { containerId: String(containerId) },
                        })
                    }
                >
                    <Text style={styles.barLabel}>Add a product</Text>
                </Pressable>
            </View>
        </View>
    );
}

function EmptyState() {
    return (
        <View style={styles.empty}>
            <Text style={styles.emptyHeading}>Nothing inside</Text>
            <Text style={styles.emptyBody}>
                Snap a photo of something, or just type its name. Anything with a date
                rises to the top as it gets closer to going off.
            </Text>
        </View>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: palette.bg,
    },
    list: {
        paddingHorizontal: layout.screenPadding,
        paddingTop: spacing.sm,
        paddingBottom: spacing.xxxl,
    },
    sectionLabel: {
        ...type.caption,
        color: palette.inkFaint,
        marginTop: spacing.xl,
        marginBottom: spacing.sm,
    },
    empty: {
        paddingTop: spacing.xl,
    },
    emptyHeading: {
        ...type.heading,
        color: palette.ink,
        marginBottom: spacing.sm,
    },
    emptyBody: {
        ...type.body,
        color: palette.inkSoft,
        lineHeight: 24,
    },
    bar: {
        paddingTop: spacing.lg,
        paddingHorizontal: layout.screenPadding,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: palette.line,
        backgroundColor: palette.bg,
    },
    barLabel: {
        ...type.body,
        color: palette.rose,
        fontWeight: '600',
    },
});