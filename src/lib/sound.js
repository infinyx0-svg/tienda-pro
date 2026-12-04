import { Platform } from 'react-native';
import { createAudioPlayer } from 'expo-audio';

// Sonido de caja registradora al registrar una venta.
// Se crea un player nuevo cada vez para poder dispararlo en ráfaga sin
// cortar el anterior, y se libera al terminar.
let cachedPlayer = null;

export async function playCashSound() {
  try {
    if (Platform.OS === 'web') {
      // En web, expo-audio usa un <audio>; basta con crear y reproducir.
      const player = createAudioPlayer(require('../../assets/sounds/cash.wav'));
      player.play();
      setTimeout(() => {
        try {
          player.remove();
        } catch (e) {}
      }, 2000);
      return;
    }

    if (!cachedPlayer) {
      cachedPlayer = createAudioPlayer(require('../../assets/sounds/cash.wav'));
    }
    cachedPlayer.seekTo(0);
    cachedPlayer.play();
  } catch (e) {
    // El sonido es un extra: si falla, la venta se registra igual.
    console.warn('cash sound failed', e);
  }
}
