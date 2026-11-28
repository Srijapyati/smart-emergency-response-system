import React, { useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { EMERGENCY_NUMBER, LOCAL_RESPONSE_NUMBER } from '../config';
import { translate } from '../services/i18n';
import { shared } from '../theme';

function dialableNumber(value) {
  const compact = String(value || '').replace(/[\s().-]/g, '');
  return /^\+?\d{2,15}$/.test(compact) ? compact : '';
}

export default function EmergencyHelplinesCard({ language }) {
  const [error, setError] = useState('');
  const emergencyDial = dialableNumber(EMERGENCY_NUMBER);
  const localDial = dialableNumber(LOCAL_RESPONSE_NUMBER);
  const showLocal = Boolean(LOCAL_RESPONSE_NUMBER) && (!localDial || !emergencyDial || localDial !== emergencyDial);

  async function openDialer(number) {
    setError('');
    const dial = dialableNumber(number);
    if (!dial) {
      setError(translate('helplineInvalid', language));
      return;
    }
    try {
      await Linking.openURL(`tel:${dial}`);
    } catch {
      setError(translate('helplineDialerUnavailable', language));
    }
  }

  return (
    <View style={shared.card}>
      <Text style={shared.heading}>{translate('helplines', language)}</Text>
      <Text style={shared.muted}>{translate('helplineIntro', language)}</Text>
      {emergencyDial ? (
        <Pressable style={shared.button} onPress={() => openDialer(EMERGENCY_NUMBER)} accessibilityRole="button">
          <Text style={shared.buttonText}>{translate('callEmergency', language)}</Text>
          <Text style={shared.buttonText}>{emergencyDial}</Text>
        </Pressable>
      ) : (
        <Text style={shared.muted}>{translate(EMERGENCY_NUMBER ? 'helplineInvalid' : 'emergencyNumberMissing', language)}</Text>
      )}
      {showLocal && (localDial ? (
        <Pressable style={shared.buttonOutline} onPress={() => openDialer(LOCAL_RESPONSE_NUMBER)} accessibilityRole="button">
          <Text style={shared.buttonOutlineText}>{translate('localResponse', language)} · {localDial}</Text>
        </Pressable>
      ) : (
        <Text style={shared.muted}>{translate('helplineInvalid', language)}</Text>
      ))}
      {!!error && <Text style={shared.error}>{error}</Text>}
    </View>
  );
}
