import { PermissionsAndroid, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
const TaskManager = Platform.OS === 'android' ? require('expo-task-manager') : null;
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../firebase';
import { API_URL } from '../config';
import SimSms from '../../modules/sim-sms';

const TASK_NAME = 'SIM_SMS_DISPATCH';
const ENABLED_KEY = 'smart-emergency-sim-sms-enabled';
const PROCESSED_KEY = 'smart-emergency-sim-sms-processed:';

function extractPushData(taskData) {
  return taskData?.notification?.request?.content?.data
    || taskData?.request?.content?.data
    || taskData?.data
    || taskData
    || {};
}

function waitForSignedInUser(timeoutMs = 10000) {
  if (auth.currentUser) return Promise.resolve(auth.currentUser);
  return new Promise((resolve) => {
    let unsubscribe = null;
    let settled = false;
    const finish = (user) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      unsubscribe?.();
      resolve(user || null);
    };
    const timer = setTimeout(() => finish(null), timeoutMs);
    unsubscribe = onAuthStateChanged(auth, finish);
  });
}

async function authenticatedRequest(path, method = 'GET', body) {
  const user = await waitForSignedInUser();
  if (!user) throw new Error('The Android app is not signed in.');
  const token = await user.getIdToken();
  const response = await fetch(API_URL + path, {
    method,
    headers: {
      Authorization: 'Bearer ' + token,
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'SMS request failed (' + response.status + ').');
  return data;
}

async function reportSmsResult(incidentId, submittedCount, error = '', attemptId = '', deliveryUnknown = false) {
  return authenticatedRequest(
    '/incidents/' + encodeURIComponent(incidentId) + '/sms-result',
    'POST',
    { submittedCount, error, ...(attemptId ? { attemptId } : {}), ...(deliveryUnknown ? { deliveryUnknown: true } : {}) }
  );
}

const activeIncidentIds = new Set();

async function processSmsPush(data) {
  if (Platform.OS !== 'android' || data?.task !== TASK_NAME) return;
  const incidentId = typeof data.incidentId === 'string' ? data.incidentId : '';
  if (!incidentId || activeIncidentIds.has(incidentId)) return;
  activeIncidentIds.add(incidentId);
  try {
    const attemptId = typeof data.attemptId === 'string' ? data.attemptId : '';
    const receiptBase = PROCESSED_KEY + incidentId;
    const receiptKey = `${receiptBase}:${attemptId || 'legacy'}`;
    const saveReceipt = (receipt) => AsyncStorage.setItem(receiptKey, JSON.stringify(receipt));
    const previousRaw = await AsyncStorage.getItem(receiptKey);
    if (previousRaw) {
      let previous;
      try { previous = JSON.parse(previousRaw); } catch { previous = { state: previousRaw }; }
      if (previous.state === 'done' || previous.state === 'unknown') return;
      if (previous.state === 'result') {
        await reportSmsResult(incidentId, previous.submittedCount, previous.error, attemptId);
        await saveReceipt({ ...previous, state: 'done' });
        return;
      }
      if (previous.state === 'sending') {
        const message = 'The Android SMS attempt was interrupted; submission could not be confirmed. Check with contacts before retrying.';
        await reportSmsResult(incidentId, 0, message, attemptId, true);
        await saveReceipt({ state: 'unknown' });
        return;
      }
    }

    // Older builds used one receipt per incident. Treat it as uncertain instead
    // of resending, because the old receipt cannot say which SMS reached the SIM.
    if (attemptId && await AsyncStorage.getItem(receiptBase)) {
      const message = 'A previous app build recorded an SMS attempt without a delivery result. Check with contacts before retrying.';
      await reportSmsResult(incidentId, 0, message, attemptId, true);
      await saveReceipt({ state: 'unknown' });
      return;
    }

    const smsState = await getSimSmsState();
    if (!smsState.enabled || !smsState.permissionGranted) {
      await reportSmsResult(incidentId, 0, 'SIM SMS is not enabled on the Android phone.', attemptId);
      return;
    }

    const payload = await authenticatedRequest(
      '/incidents/' + encodeURIComponent(incidentId) + '/sms-payload'
    );
    const contacts = Array.isArray(payload.contacts) ? payload.contacts.slice(0, 3) : [];
    if (!contacts.length || !payload.message) {
      await reportSmsResult(incidentId, 0, 'No emergency contacts are available.', attemptId);
      return;
    }

    await saveReceipt({ state: 'sending' });
    let submittedCount = 0;
    for (const contact of contacts) {
      try {
        await SimSms.sendTextMessage(contact.phone, payload.message);
        submittedCount += 1;
      } catch (error) {
        console.warn('SIM SMS submission failed for one contact:', error?.message || 'unknown error');
      }
    }

    const resultError = submittedCount === contacts.length
      ? ''
      : 'One or more messages could not be submitted by the Android phone.';
    const resultReceipt = { state: 'result', submittedCount, error: resultError };
    await saveReceipt(resultReceipt);
    await reportSmsResult(incidentId, submittedCount, resultError, attemptId);
    await saveReceipt({ ...resultReceipt, state: 'done' });
  } finally {
    activeIncidentIds.delete(incidentId);
  }
}

if (Platform.OS === 'android') {
  TaskManager.defineTask(TASK_NAME, async ({ data, error }) => {
    if (error) {
      console.warn('SIM SMS background task failed:', error.message);
      return;
    }
    try {
      await processSmsPush(extractPushData(data));
    } catch (taskError) {
      console.warn('SIM SMS notification could not be processed:', taskError?.message || 'unknown error');
    }
  });
  Notifications.registerTaskAsync(TASK_NAME).catch((error) => {
    console.warn('SIM SMS background task registration failed:', error.message);
  });
}

export async function getSimSmsState() {
  if (Platform.OS !== 'android') {
    return { available: false, enabled: false, permissionGranted: false };
  }
  const permissionGranted = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.SEND_SMS);
  const optedIn = (await AsyncStorage.getItem(ENABLED_KEY)) === 'true';
  return { available: true, enabled: optedIn && permissionGranted, permissionGranted };
}

export async function enableAutomaticSimSms() {
  if (Platform.OS !== 'android') {
    return { enabled: false, error: 'Automatic SIM SMS is available in the Android app.' };
  }
  const result = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.SEND_SMS, {
    title: 'Allow emergency SMS from this phone',
    message: 'The app uses this phone SIM to text your saved emergency contacts when you send an SOS.',
    buttonPositive: 'Allow',
    buttonNegative: 'Not now',
  });
  if (result !== PermissionsAndroid.RESULTS.GRANTED) {
    await AsyncStorage.removeItem(ENABLED_KEY);
    return { enabled: false, error: 'Android did not grant SMS permission. Automatic SIM SMS is off.' };
  }
  await AsyncStorage.setItem(ENABLED_KEY, 'true');
  return { enabled: true, error: '' };
}

export async function disableAutomaticSimSms() {
  await AsyncStorage.removeItem(ENABLED_KEY);
}

export function subscribeToSimSmsPush() {
  if (Platform.OS !== 'android') return () => {};
  const subscription = Notifications.addNotificationReceivedListener((notification) => {
    const data = notification.request?.content?.data || {};
    if (data.task === TASK_NAME) {
      processSmsPush(data).catch((error) => {
        console.warn('SIM SMS notification could not be processed:', error?.message || 'unknown error');
      });
    }
  });
  return () => subscription.remove();
}
