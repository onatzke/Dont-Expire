import { useFocusEffect, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ContainerSummary,
  createContainer,
  deleteContainer,
  listContainers,
  renameContainer,
} from '@/db/containers';
import { listPhotoUris } from '@/db/products';
import { daysRemaining, formatRemaining, statusFor } from '@/domain/expiry';
import type { ContainerType } from '@/domain/types';
import { deletePhotos } from '@/lib/photos';
import { layout, palette, radius, spacing, statusColors, type } from '@/theme/tokens';

type SheetState =
    | { mode: 'closed' }
    | { mode: 'create' }
    | { mode: 'rename'; id: number; name: string };

export default function HomeScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const [containers, setContainers] = useState<ContainerSummary[]>([]);
  const [sheet, setSheet] = useState<SheetState>({ mode: 'closed' });

  const refresh = useCallback(async () => {
    setContainers(await listContainers(db));
  }, [db]);

  useFocusEffect(
      useCallback(() => {
        refresh();
      }, [refresh])
  );

  const handleLongPress = (container: ContainerSummary) => {
    Alert.alert(container.name, undefined, [
      {
        text: 'Rename',
        onPress: () =>
            setSheet({
              mode: 'rename',
              id: container.id,
              name: container.name,
            }),
      },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => confirmDelete(container),
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const confirmDelete = (container: ContainerSummary) => {
    Alert.alert(
        `Delete ${container.name}?`,
        container.productCount > 0
            ? `${container.productCount} items will be removed with it.`
            : undefined,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: async () => {
              const uris = await listPhotoUris(db, container.id);
              await deleteContainer(db, container.id);
              deletePhotos(uris);
              refresh();
            },
          },
        ]
    );
  };

  const handleSave = async (name: string, type: ContainerType) => {
    if (sheet.mode === 'create') {
      await createContainer(db, name, type);
    } else if (sheet.mode === 'rename') {
      await renameContainer(db, sheet.id, name);
    }
    setSheet({ mode: 'closed' });
    refresh();
  };

  return (
      <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
        <FlatList
            data={containers}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={styles.list}
            ListHeaderComponent={<Text style={styles.title}>Don&rsquo;t Expire</Text>}
            ListEmptyComponent={<EmptyState />}
            renderItem={({ item }) => (
                <ContainerRow
                    container={item}
                    onPress={() => router.push(`/container/${item.id}`)}
                    onLongPress={() => handleLongPress(item)}
                />
            )}
            ListFooterComponent={
              <Pressable
                  style={styles.addRow}
                  onPress={() => setSheet({ mode: 'create' })}
              >
                <Text style={styles.addLabel}>Add a fridge or freezer</Text>
              </Pressable>
            }
        />

        <NameSheet
            state={sheet}
            onCancel={() => setSheet({ mode: 'closed' })}
            onSave={handleSave}
        />
      </SafeAreaView>
  );
}

function ContainerRow({
                        container,
                        onPress,
                        onLongPress,
                      }: {
  container: ContainerSummary;
  onPress: () => void;
  onLongPress: () => void;
}) {
  const days = daysRemaining(container.soonestExpiry);
  const status = statusFor(days, container.type);
  const accent =
      container.productCount === 0 ? palette.line : statusColors[status].fg;

  const detail =
      container.productCount === 0
          ? 'Empty'
          : container.soonestExpiry === null
              ? `${container.productCount} items`
              : `${container.productCount} items · ${formatRemaining(days)}`;

  return (
      <Pressable
          style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
          onPress={onPress}
          onLongPress={onLongPress}
      >
        <View style={[styles.edgeBar, { backgroundColor: accent }]} />
        <View style={styles.rowBody}>
          <Text style={styles.rowKicker}>{container.type.toUpperCase()}</Text>
          <Text style={styles.rowName} numberOfLines={1}>
            {container.name}
          </Text>
          <Text
              style={[
                styles.rowDetail,
                container.productCount > 0 &&
                container.soonestExpiry !== null && {
                  color: statusColors[status].fg,
                },
              ]}
          >
            {detail}
          </Text>
        </View>
      </Pressable>
  );
}

function EmptyState() {
  return (
      <View style={styles.empty}>
        <Text style={styles.emptyHeading}>Nothing tracked yet</Text>
        <Text style={styles.emptyBody}>
          Add a fridge or freezer, then start filling it. Whatever is closest to
          going off stays at the top.
        </Text>
      </View>
  );
}

function NameSheet({
                     state,
                     onCancel,
                     onSave,
                   }: {
  state: SheetState;
  onCancel: () => void;
  onSave: (name: string, type: ContainerType) => void;
}) {
  const [name, setName] = useState('');
  const [type, setType] = useState<ContainerType>('fridge');

  const visible = state.mode !== 'closed';
  const isRename = state.mode === 'rename';

  const handleShow = () => {
    setName(state.mode === 'rename' ? state.name : '');
    setType('fridge');
  };

  return (
      <Modal
          visible={visible}
          animationType="slide"
          transparent
          onShow={handleShow}
          onRequestClose={onCancel}
      >
        <Pressable style={styles.backdrop} onPress={onCancel} />
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>
              {isRename ? 'Rename' : 'New container'}
            </Text>

            <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="Kitchen fridge"
                placeholderTextColor={palette.inkFaint}
                autoFocus
                returnKeyType="done"
                onSubmitEditing={() => name.trim() && onSave(name, type)}
            />

            {!isRename && (
                <View style={styles.typeChoice}>
                  <TypeOption
                      label="Fridge"
                      selected={type === 'fridge'}
                      onPress={() => setType('fridge')}
                  />
                  <TypeOption
                      label="Freezer"
                      selected={type === 'freezer'}
                      onPress={() => setType('freezer')}
                  />
                </View>
            )}

            <View style={styles.sheetActions}>
              <Pressable onPress={onCancel} hitSlop={12}>
                <Text style={styles.secondaryAction}>Cancel</Text>
              </Pressable>
              <Pressable
                  onPress={() => name.trim() && onSave(name, type)}
                  disabled={!name.trim()}
                  hitSlop={12}
              >
                <Text
                    style={[
                      styles.primaryAction,
                      !name.trim() && styles.actionDisabled,
                    ]}
                >
                  {isRename ? 'Save' : 'Add'}
                </Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
  );
}

function TypeOption({
                      label,
                      selected,
                      onPress,
                    }: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
      <Pressable onPress={onPress} hitSlop={8}>
        <Text style={[styles.typeLabel, selected && styles.typeLabelSelected]}>
          {label}
        </Text>
        <View style={[styles.typeRule, selected && styles.typeRuleSelected]} />
      </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: palette.bg,
  },
  list: {
    paddingHorizontal: layout.screenPadding,
    paddingBottom: spacing.xxxl,
  },
  title: {
    ...type.display,
    color: palette.ink,
    marginTop: spacing.xl,
    marginBottom: spacing.xxl,
  },
  row: {
    flexDirection: 'row',
    paddingVertical: spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.line,
  },
  rowPressed: {
    opacity: 0.55,
  },
  edgeBar: {
    width: layout.edgeBarWidth,
    borderRadius: radius.pill,
    marginRight: spacing.lg,
  },
  rowBody: {
    flex: 1,
  },
  rowKicker: {
    ...type.caption,
    color: palette.inkFaint,
    marginBottom: spacing.xs,
  },
  rowName: {
    ...type.heading,
    color: palette.ink,
  },
  rowDetail: {
    ...type.label,
    color: palette.inkSoft,
    marginTop: spacing.xs,
  },
  addRow: {
    paddingVertical: spacing.lg,
  },
  addLabel: {
    ...type.body,
    color: palette.rose,
  },
  empty: {
    paddingVertical: spacing.xl,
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
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(46,42,44,0.25)',
  },
  sheet: {
    backgroundColor: palette.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    padding: layout.screenPadding,
    paddingBottom: spacing.xxxl,
  },
  sheetTitle: {
    ...type.heading,
    color: palette.ink,
    marginBottom: spacing.lg,
  },
  input: {
    ...type.title,
    color: palette.ink,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.lineStrong,
  },
  typeChoice: {
    flexDirection: 'row',
    gap: spacing.xl,
    marginTop: spacing.xl,
  },
  typeLabel: {
    ...type.body,
    color: palette.inkSoft,
    paddingBottom: spacing.sm,
  },
  typeLabelSelected: {
    color: palette.ink,
  },
  typeRule: {
    height: 2,
    borderRadius: radius.pill,
    backgroundColor: 'transparent',
  },
  typeRuleSelected: {
    backgroundColor: palette.rose,
  },
  sheetActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.xl,
    marginTop: spacing.xxl,
  },
  primaryAction: {
    ...type.body,
    color: palette.rose,
    fontWeight: '600',
  },
  secondaryAction: {
    ...type.body,
    color: palette.inkSoft,
  },
  actionDisabled: {
    color: palette.inkFaint,
  },
});