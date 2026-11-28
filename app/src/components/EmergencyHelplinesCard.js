import React, { useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { LOCAL_RESPONSE_NUMBER } from '../config';
import { translate } from '../services/i18n';
import { shared } from '../theme';

const INDIA_HELPLINES = [
  { number: '112', label: 'indiaEmergency112' },
  { number: '102', label: 'indiaAmbulance102' },
  { number: '1098', label: 'indiaChildline1098' },
];

function dialableNumber(value) {
  const compact = String(value || '').replace(/[\s().-]/g, '');
  return /^\+?\d{2,15}$/.test(compact) ? compact : '';
}

export default function EmergencyHelplinesCard({ language }) {
  const [error, setError] = useState('');
  const localDial = dialableNumber(LOCAL_RESPONSE_NUMBER);
  const showLocal = Boolean(LOCAL_RESPONSE_NUMBER) && (!localDial || !INDIA_HELPLINES.some((line) => line.number === localDial));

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
      <Text style={shared.heading}>{translate('indiaHelplines', language)}</Text>
      <Text style={shared.muted}>{translate('indiaHelplineIntro', language)}</Text>
      {INDIA_HELPLINES.map((line, index) => (
        <Pressable key={line.number} style={index === 0 ? shared.button : shared.buttonOutline} onPress={() => openDialer(line.number)} accessibilityRole="button" accessibilityLabel={`${translate(line.label, language)}, ${line.number}`} accessibilityHint={translate('helplineCallHint', language)}>
          <Text style={index === 0 ? shared.buttonText : shared.buttonOutlineText}>{translate(line.label, language)} · {line.number}</Text>
        </Pressable>
      ))}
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
