import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

const PHOTO_DIRECTORY = 'photos';
const OUTPUT_SIZE = 512;
const COMPRESSION = 0.7;

type Capture = {
    uri: string;
    width: number;
    height: number;
};

function photosDirectory(): Directory {
    const directory = new Directory(Paths.document, PHOTO_DIRECTORY);
    if (!directory.exists) {
        directory.create();
    }
    return directory;
}

function uniqueName(): string {
    return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
}

async function savePhoto({ uri, width, height }: Capture): Promise<string> {
    const context = ImageManipulator.manipulate(uri);

    if (width > 0 && height > 0) {
        const side = Math.min(width, height);
        context.crop({
            originX: Math.round((width - side) / 2),
            originY: Math.round((height - side) / 2),
            width: side,
            height: side,
        });
    }

    const rendered = await context.resize({ width: OUTPUT_SIZE }).renderAsync();
    const saved = await rendered.saveAsync({
        compress: COMPRESSION,
        format: SaveFormat.JPEG,
    });

    context.release();
    rendered.release();

    const target = new File(photosDirectory(), uniqueName());
    new File(saved.uri).move(target);

    return target.uri;
}

export function deletePhoto(uri: string | null | undefined): void {
    if (!uri) return;
    try {
        const file = new File(uri);
        if (file.exists) {
            file.delete();
        }
    } catch {
        return;
    }
}

export function deletePhotos(uris: string[]): void {
    uris.forEach(deletePhoto);
}

export async function takePhoto(): Promise<string | null> {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) return null;

    const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        quality: 1,
        exif: false,
    });

    if (result.canceled) return null;
    return savePhoto(result.assets[0]);
}

export async function pickPhoto(): Promise<string | null> {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return null;

    const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 1,
        exif: false,
    });

    if (result.canceled) return null;
    return savePhoto(result.assets[0]);
}