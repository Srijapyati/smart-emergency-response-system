import { Platform } from 'react-native';
import { requireNativeModule } from 'expo-modules-core';

const SimSms = Platform.OS === 'android' ? requireNativeModule('SimSms') : null;

export default SimSms;
