import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { Suspense } from 'react';
import { ActivityIndicator, View } from 'react-native';
import 'react-native-reanimated';

import { DATABASE_NAME, migrate } from '@/db/migrations';
import { palette } from '@/theme/tokens';

function Loading() {
    return (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.bg }}>
            <ActivityIndicator color={palette.rose} />
        </View>
    );
}

export default function RootLayout() {
    return (
        <Suspense fallback={<Loading />}>
            <SQLiteProvider databaseName={DATABASE_NAME} onInit={migrate} useSuspense>
                <StatusBar style="dark" />
                <Stack
                    screenOptions={{
                        headerShadowVisible: false,
                        headerBackTitle: '',
                        headerStyle: { backgroundColor: palette.bg },
                        headerTitleStyle: { color: palette.ink, fontSize: 17 },
                        headerTintColor: palette.rose,
                        contentStyle: { backgroundColor: palette.bg },
                    }}
                >
                    <Stack.Screen name="index" options={{ headerShown: false }} />
                </Stack>
            </SQLiteProvider>
        </Suspense>
    );
}