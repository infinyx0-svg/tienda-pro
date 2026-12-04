import { Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';

// Comprime a JPEG base64. 720px / calidad 0.65 deja ~40-70 KB, que cabe de
// sobra en un documento de Firestore (límite 1 MB).
async function compress(uri, maxWidth = 720) {
  try {
    const out = await ImageManipulator.manipulateAsync(
      uri,
      [{ resize: { width: maxWidth } }],
      { compress: 0.65, format: ImageManipulator.SaveFormat.JPEG, base64: true }
    );
    if (!out.base64) return { error: 'La imagen salió vacía. Intenta de nuevo.' };
    return { dataUri: `data:image/jpeg;base64,${out.base64}` };
  } catch (e) {
    console.warn('compress error', e);
    return { error: 'No se pudo procesar la imagen.' };
  }
}

// En web, expo-image-picker abre el selector de archivos del navegador.
// En Android/iOS pide permiso real de galería.
export async function pickFromGallery({ square = false } = {}) {
  try {
    if (Platform.OS !== 'web') {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        return {
          error: perm.canAskAgain
            ? 'Necesitamos permiso para ver tus fotos. Acepta el permiso y vuelve a intentar.'
            : 'El permiso de fotos está bloqueado. Actívalo en Ajustes del teléfono → Apps → Tienda Pro → Permisos.',
        };
      }
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: square,
      aspect: square ? [1, 1] : undefined,
      quality: 0.9,
      exif: false,
    });
    if (res.canceled || !res.assets?.length) return { canceled: true };
    return await compress(res.assets[0].uri, square ? 512 : 720);
  } catch (e) {
    console.warn('gallery error', e);
    return { error: `No se pudo abrir la galería: ${e?.message || 'error desconocido'}` };
  }
}

export async function takePhoto({ square = false } = {}) {
  try {
    if (Platform.OS === 'web') {
      // En web no hay cámara nativa: el navegador ofrece la cámara dentro del
      // selector de archivos (capture). Si no, cae a la galería.
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.9,
      });
      if (res.canceled || !res.assets?.length) return { canceled: true };
      return await compress(res.assets[0].uri, square ? 512 : 720);
    }

    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      return {
        error: perm.canAskAgain
          ? 'Necesitamos permiso para usar la cámara. Acepta el permiso y vuelve a intentar.'
          : 'El permiso de cámara está bloqueado. Actívalo en Ajustes del teléfono → Apps → Tienda Pro → Permisos.',
      };
    }
    const res = await ImagePicker.launchCameraAsync({
      allowsEditing: square,
      aspect: square ? [1, 1] : undefined,
      quality: 0.9,
      exif: false,
    });
    if (res.canceled || !res.assets?.length) return { canceled: true };
    return await compress(res.assets[0].uri, square ? 512 : 720);
  } catch (e) {
    console.warn('camera error', e);
    return { error: `No se pudo abrir la cámara: ${e?.message || 'error desconocido'}` };
  }
}
