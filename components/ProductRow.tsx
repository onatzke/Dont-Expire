import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { daysRemaining, formatDate, statusFor } from '@/domain/expiry';
import type { ContainerType, Product } from '@/domain/types';
import { layout, palette, radius, spacing, statusColors, type } from '@/theme/tokens';

function countdown(days: number | null): { value: string; unit: string } {
    if (days === null) return { value: '—', unit: 'no date' };
    if (days < 0) {
        const over = Math.abs(days);
        return { value: String(over), unit: over === 1 ? 'day over' : 'days over' };
    }
    if (days === 0) return { value: '0', unit: 'last day' };
    return { value: String(days), unit: days === 1 ? 'day left' : 'days left' };
}

export function ProductRow({
                               product,
                               containerType,
                               onPress,
                               onLongPress,
                           }: {
    product: Product;
    containerType: ContainerType;
    onPress: () => void;
    onLongPress: () => void;
}) {
    const days = daysRemaining(product.effectiveExpiry);
    const status = statusFor(days, containerType);
    const colors = statusColors[status];
    const { value, unit } = countdown(days);
    const isExpired = status === 'expired';

    const subtitle = product.effectiveExpiry
        ? formatDate(product.effectiveExpiry)
        : 'Add a date to track it';

    return (
        <Pressable
            style={({ pressed }) => [
                styles.row,
                isExpired && styles.rowExpired,
                pressed && styles.pressed,
            ]}
            onPress={onPress}
            onLongPress={onLongPress}
        >
            <View style={[styles.edgeBar, { backgroundColor: colors.fg }]} />

            {product.photoUri ? (
                <Image
                    source={{ uri: product.photoUri }}
                    style={styles.thumb}
                    contentFit="cover"
                    transition={120}
                />
            ) : (
                <View style={[styles.thumb, styles.thumbEmpty, { backgroundColor: colors.bg }]}>
                    <Text style={[styles.thumbLetter, { color: colors.fg }]}>
                        {product.name?.trim().charAt(0).toUpperCase() ?? '?'}
                    </Text>
                </View>
            )}

            <View style={styles.body}>
                <Text style={styles.name} numberOfLines={1}>
                    {product.name?.trim() || 'Unnamed'}
                </Text>
                <Text style={styles.subtitle} numberOfLines={1}>
                    {subtitle}
                </Text>
            </View>

            <View style={styles.countdown}>
                <Text style={[styles.value, { color: colors.fg }]}>{value}</Text>
                <Text style={styles.unit}>{unit}</Text>
            </View>

            {product.isOpened && <View style={styles.fold} pointerEvents="none" />}
        </Pressable>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: spacing.md,
        paddingHorizontal: layout.screenPadding,
        marginHorizontal: -layout.screenPadding,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: palette.line,
    },
    rowExpired: {
        backgroundColor: palette.expiredRow,
        borderBottomColor: palette.expiredRow,
    },
    pressed: {
        opacity: 0.55,
    },
    edgeBar: {
        width: layout.edgeBarWidth,
        height: layout.thumbSize,
        borderRadius: radius.pill,
        marginRight: spacing.md,
    },
    thumb: {
        width: layout.thumbSize,
        height: layout.thumbSize,
        borderRadius: radius.md,
    },
    thumbEmpty: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    thumbLetter: {
        ...type.heading,
        fontSize: 24,
    },
    body: {
        flex: 1,
        marginLeft: spacing.lg,
        marginRight: spacing.md,
    },
    name: {
        ...type.body,
        fontSize: 17,
        color: palette.ink,
    },
    subtitle: {
        ...type.label,
        color: palette.inkSoft,
        marginTop: spacing.xs,
    },
    countdown: {
        alignItems: 'flex-end',
        minWidth: 56,
    },
    value: {
        fontSize: 30,
        fontWeight: '300',
        letterSpacing: -1,
        lineHeight: 34,
    },
    unit: {
        ...type.caption,
        color: palette.inkFaint,
    },
    fold: {
        position: 'absolute',
        top: 0,
        right: 0,
        width: 0,
        height: 0,
        borderTopWidth: layout.foldSize,
        borderTopColor: palette.roseFold,
        borderLeftWidth: layout.foldSize,
        borderLeftColor: 'transparent',
    },
});