import Constants from 'expo-constants';

/** "Version x.y.z" from the app config, or null when unavailable. */
export const appVersionLabel = Constants.expoConfig?.version ? `Version ${Constants.expoConfig.version}` : null;
