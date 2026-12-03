// CONFIGURACION DE FIREBASE
//
// Pega aqui los datos de tu proyecto de Firebase (Consola de Firebase ->
// Configuracion del proyecto -> Tus apps -> Configuracion del SDK).
//
// Tambien puedes dejar estos valores vacios y configurarlo desde la propia
// app, en Ajustes -> Firebase. Lo que se guarde en la app tiene prioridad.

export const firebaseConfig = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: '',
};

// Codigo de tienda por defecto. Todos los dispositivos que usen el MISMO
// codigo ven los mismos productos, ventas y deudas en tiempo real.
export const defaultStoreId = 'mi-tienda';
