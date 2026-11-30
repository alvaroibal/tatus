// Mensajes de error de la sincronización: genéricos, nunca llevan datos.
// Viven aparte del runner para que la UI ligera (Ajustes) pueda reconocerlos.

export const SYNC_MESSAGES = {
  network: 'No hay conexión con el servidor. Se volverá a intentar.',
  denied: 'El servidor no reconoce este móvil en la familia.',
  locked: 'Demasiados intentos. Prueba más tarde.',
  quota: 'El archivo de la familia ha llegado al límite del servidor.',
  tooLarge: 'Una foto es demasiado grande para sincronizarse.',
  generic: 'No se pudo sincronizar. Se volverá a intentar.',
} as const
