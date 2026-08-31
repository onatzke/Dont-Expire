import DateTimePicker from '@react-native-community/datetimepicker';
import Slider from '@react-native-community/slider';
import { Image } from 'expo-image';
import { useState } from 'react';
import {
    Pressable,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TextInput,
    View,
} from 'react-native';
import { formatDate, fromDateKey, toDateKey, today } from '@/domain/expiry';
import type { Product, ProductDraft } from '@/domain/types';
import { deletePhoto, pickPhoto, takePhoto } from '@/lib/photos';
import { layout, palette, radius, spacing, type } from '@/theme/tokens';

const MIN_DAYS = 1;
const MAX_DAYS = 30;
const DEFAULT_DAYS = 3;

type PickerTarget = 'expiry' | 'opened' | null;

export function ProductForm({
                                containerId,
                                initial,
                                submitLabel,
                                onSubmit,
                            }: {
    containerId: number;
    initial?: Product | null;
    submitLabel: string;
    onSubmit: (draft: ProductDraft) => void;
}) {
    const originalPhoto = initial?.photoUri ?? null;

    const [photoUri, setPhotoUri] = useState<string | null>(originalPhoto);
    const [name, setName] = useState(initial?.name ?? '');
    const [expiryDate, setExpiryDate] = useState<string | null>(initial?.expiryDate ?? null);
    const [isOpened, setIsOpened] = useState(initial?.isOpened ?? false);
    const [openedAt, setOpenedAt] = useState(initial?.openedAt ?? today());
    const [daysAfterOpen, setDaysAfterOpen] = useState(
        initial?.daysAfterOpen ?? DEFAULT_DAYS
    );
    const [picker, setPicker] = useState<PickerTarget>(null);
    const [busy, setBusy] = useState(false);

    const canSave = name.trim().length > 0 || photoUri !== null;

    const replacePhoto = (uri: string | null) => {
        if (photoUri && photoUri !== originalPhoto) {
            deletePhoto(photoUri);
        }
        setPhotoUri(uri);
    };

    const capture = async (source: 'camera' | 'library') => {
        if (busy) return;
        setBusy(true);
        try {
            const uri = source === 'camera' ? await takePhoto() : await pickPhoto();
            if (uri) replacePhoto(uri);
        } finally {
            setBusy(false);
        }
    };

    const handleSubmit = () => {
        if (!canSave) return;
        onSubmit({
            containerId,
            name: name.trim() || null,
            photoUri,
            addedAt: initial?.addedAt ?? today(),
            expiryDate,
            isOpened,
            openedAt: isOpened ? openedAt : null,
            daysAfterOpen: isOpened ? daysAfterOpen : null,
        });
    };

    return (
        <ScrollView
            style={styles.screen}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
        >
            <View style={styles.photoBlock}>
                <Pressable style={styles.photoFrame} onPress={() => capture('camera')}>
                    {photoUri ? (
                        <Image source={{ uri: photoUri }} style={styles.photo} contentFit="cover" />
                    ) : (
                        <View style={styles.photoPlaceholder}>
                            <Text style={styles.photoPlaceholderText}>
                                {busy ? 'Working…' : 'Take photo'}
                            </Text>
                        </View>
                    )}
                </Pressable>

                <View style={styles.photoActions}>
                    <Pressable onPress={() => capture('camera')} hitSlop={8}>
                        <Text style={styles.link}>{photoUri ? 'Retake' : 'Camera'}</Text>
                    </Pressable>
                    <Pressable onPress={() => capture('library')} hitSlop={8}>
                        <Text style={styles.link}>Choose</Text>
                    </Pressable>
                    {photoUri && (
                        <Pressable onPress={() => replacePhoto(null)} hitSlop={8}>
                            <Text style={styles.linkMuted}>Remove</Text>
                        </Pressable>
                    )}
                </View>
            </View>

            <TextInput
                style={styles.nameInput}
                value={name}
                onChangeText={setName}
                placeholder="Name (optional)"
                placeholderTextColor={palette.inkFaint}
                returnKeyType="done"
            />

            <Pressable style={styles.field} onPress={() => setPicker('expiry')}>
                <Text style={styles.fieldLabel}>BEST BEFORE</Text>
                <View style={styles.fieldValueRow}>
                    <Text style={expiryDate ? styles.fieldValue : styles.fieldValueEmpty}>
                        {expiryDate ? formatDate(expiryDate) : 'Not set'}
                    </Text>
                    {expiryDate && (
                        <Pressable onPress={() => setExpiryDate(null)} hitSlop={12}>
                            <Text style={styles.linkMuted}>Clear</Text>
                        </Pressable>
                    )}
                </View>
            </Pressable>

            <View style={styles.switchRow}>
                <Text style={styles.fieldLabel}>OPENED</Text>
                <Switch
                    value={isOpened}
                    onValueChange={setIsOpened}
                    trackColor={{ false: palette.line, true: palette.roseFold }}
                    thumbColor={isOpened ? palette.rose : palette.surface}
                />
            </View>

            {isOpened && (
                <View style={styles.openedBlock}>
                    <Text style={styles.fieldLabel}>KEEPS FOR</Text>
                    <View style={styles.daysRow}>
                        <Text style={styles.daysValue}>{daysAfterOpen}</Text>
                        <Text style={styles.daysSuffix}>
                            {daysAfterOpen === 1 ? 'day after opening' : 'days after opening'}
                        </Text>
                    </View>
                    <Slider
                        value={daysAfterOpen}
                        onValueChange={(value) => setDaysAfterOpen(Math.round(value))}
                        minimumValue={MIN_DAYS}
                        maximumValue={MAX_DAYS}
                        step={1}
                        minimumTrackTintColor={palette.rose}
                        maximumTrackTintColor={palette.line}
                        thumbTintColor={palette.rose}
                        style={styles.slider}
                    />

                    <Pressable style={styles.field} onPress={() => setPicker('opened')}>
                        <Text style={styles.fieldLabel}>OPENED ON</Text>
                        <Text style={styles.fieldValue}>{formatDate(openedAt)}</Text>
                    </Pressable>
                </View>
            )}

            <Pressable style={styles.submit} onPress={handleSubmit} hitSlop={8}>
                <Text style={[styles.submitLabel, !canSave && styles.submitDisabled]}>
                    {submitLabel}
                </Text>
            </Pressable>

            {!canSave && (
                <Text style={styles.hint}>Add a photo or a name to save this.</Text>
            )}

            {picker && (
                <DateTimePicker
                    value={
                        picker === 'expiry'
                            ? expiryDate
                                ? fromDateKey(expiryDate)
                                : new Date()
                            : fromDateKey(openedAt)
                    }
                    mode="date"
                    onChange={(event, selected) => {
                        const target = picker;
                        setPicker(null);
                        if (event.type !== 'set' || !selected) return;
                        if (target === 'expiry') setExpiryDate(toDateKey(selected));
                        else setOpenedAt(toDateKey(selected));
                    }}
                />
            )}
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: palette.bg,
    },
    content: {
        paddingHorizontal: layout.screenPadding,
        paddingTop: spacing.lg,
        paddingBottom: spacing.xxxl,
    },
    photoBlock: {
        alignItems: 'center',
        marginBottom: spacing.xl,
    },
    photoFrame: {
        width: 160,
        height: 160,
        borderRadius: radius.lg,
        overflow: 'hidden',
    },
    photo: {
        width: '100%',
        height: '100%',
    },
    photoPlaceholder: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: palette.roseSoft,
    },
    photoPlaceholderText: {
        ...type.label,
        color: palette.rose,
    },
    photoActions: {
        flexDirection: 'row',
        gap: spacing.xl,
        marginTop: spacing.md,
    },
    link: {
        ...type.label,
        color: palette.rose,
    },
    linkMuted: {
        ...type.label,
        color: palette.inkSoft,
    },
    nameInput: {
        ...type.title,
        color: palette.ink,
        paddingVertical: spacing.sm,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: palette.lineStrong,
        marginBottom: spacing.xl,
    },
    field: {
        paddingVertical: spacing.md,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: palette.line,
    },
    fieldLabel: {
        ...type.caption,
        color: palette.inkFaint,
        marginBottom: spacing.xs,
    },
    fieldValueRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    fieldValue: {
        ...type.body,
        color: palette.ink,
    },
    fieldValueEmpty: {
        ...type.body,
        color: palette.inkFaint,
    },
    switchRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: spacing.md,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: palette.line,
    },
    openedBlock: {
        marginLeft: spacing.lg,
        paddingTop: spacing.md,
    },
    daysRow: {
        flexDirection: 'row',
        alignItems: 'baseline',
        gap: spacing.sm,
    },
    daysValue: {
        fontSize: 34,
        fontWeight: '300',
        letterSpacing: -1,
        color: palette.rose,
    },
    daysSuffix: {
        ...type.body,
        color: palette.inkSoft,
    },
    slider: {
        marginTop: spacing.xs,
        marginBottom: spacing.md,
        marginHorizontal: -spacing.md,
    },
    submit: {
        marginTop: spacing.xxl,
        alignItems: 'center',
    },
    submitLabel: {
        ...type.heading,
        color: palette.rose,
    },
    submitDisabled: {
        color: palette.inkFaint,
    },
    hint: {
        ...type.label,
        color: palette.inkSoft,
        textAlign: 'center',
        marginTop: spacing.sm,
    },
});