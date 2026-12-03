import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';

// Devuelve un data URI comprimido (base64) listo para guardar en Firestore.
// Se comprime a 640px y calidad 0.6 para no superar el limite de 1 MB por documento.
export async function pickProductImage() {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    return { error: 'Necesitamos permiso para acceder a tus fotos.' };
  }
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ImagePicker.MediaTypeOptions.Images,
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.8,
  });
  if (res.canceled || !res.assets?.length) return { canceled: true };
  return compress(res.assets[0].uri);
}

export async function takeProductPhoto() {
  const perm = await ImagePicker.requestCameraPermissionsAsync();
  if (!perm.granted) {
    return { error: 'Necesitamos permiso para usar la camara.' };
  }
  const res = await ImagePicker.launchCameraAsync({
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.8,
  });
  if (res.canceled || !res.assets?.length) return { canceled: true };
  return compress(res.assets[0].uri);
}

async function compress(uri) {
  try {
    const out = await ImageManipulator.manipulateAsync(
      uri,
      [{ resize: { width: 640 } }],
      { compress: 0.6, format: ImageManipulator.SaveFormat.JPEG, base64: true }
    );
    return { dataUri: `data:image/jpeg;base64,${out.base64}` };
  } catch (e) {
    return { error: 'No se pudo procesar la imagen.' };
  }
}
