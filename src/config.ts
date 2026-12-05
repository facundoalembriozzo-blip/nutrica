import { Platform } from 'react-native';

export const APP_NAME = 'NUTRICA';
export const APP_SLOGAN = 'MEDÍ TU SALUD';
export const APP_VERSION = '1.0.0';
/** Identificación pedida por Open Food Facts para clientes automáticos (sin datos personales). */
export const APP_USER_AGENT = `NUTRICA/${APP_VERSION} (${Platform.OS}; app de seguimiento nutricional)`;

/**
 * USDA FoodData Central exige una clave de api.data.gov (gratuita). DEMO_KEY funciona pero
 * con un límite muy bajo (~10 consultas/hora por IP). El usuario puede cargar su propia clave
 * gratuita en Perfil → Fuentes de datos; se guarda solo en el dispositivo.
 */
export const USDA_DEFAULT_KEY = process.env.EXPO_PUBLIC_FDC_API_KEY || 'DEMO_KEY';

/** Servidor Web Push opcional para recordatorios en iPhone (ver server/push-worker). Vacío = no configurado. */
export const PUSH_SERVER_URL = process.env.EXPO_PUBLIC_PUSH_SERVER_URL || '';
export const PUSH_VAPID_PUBLIC_KEY = process.env.EXPO_PUBLIC_VAPID_PUBLIC_KEY || '';

export const IS_WEB = Platform.OS === 'web';
