import React, { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { ALLOWED_EMAIL_DOMAIN } from '../../config';
import { registerStudent } from '../../services/auth';
import { translate } from '../../services/i18n';
import { colors, shared } from '../../theme';

export default function RegisterScreen({ navigation }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit() {
    setBusy(true);
    setError('');
    try {
      await registerStudent({ name, email, phone, password });
    } catch (e) {
      setError(e.message || 'Could not create your account. Try again.');
      setBusy(false);
    }
  }

  return (
    <ScrollView style={shared.screen} contentContainerStyle={shared.content} keyboardShouldPersistTaps="handled">
      <View style={shared.card}>
        <Text style={shared.title}>{translate('account')}</Text>
        <Text style={shared.muted}>
          {ALLOWED_EMAIL_DOMAIN ? `This deployment allows accounts ending in @${ALLOWED_EMAIL_DOMAIN}.` : translate('emailDomainNote')} Responders must apply and be verified; operators and admins are assigned by an administrator.
        </Text>
        <Text style={shared.inputLabel}>Full name</Text>
        <TextInput style={shared.input} value={name} onChangeText={setName} autoComplete="name" accessibilityLabel={translate('fullName')} />
        <Text style={shared.inputLabel}>Email address</Text>
        <TextInput
          style={shared.input}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          autoComplete="email"
          placeholderTextColor={colors.muted}
          accessibilityLabel={translate('emailAddress')}
        />
        <Text style={shared.inputLabel}>Phone number with country code</Text>
        <TextInput
          style={shared.input}
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          autoComplete="tel"
          placeholderTextColor={colors.muted}
          accessibilityLabel="Phone number"
        />
        <Text style={shared.inputLabel}>Password (at least 8 characters)</Text>
        <TextInput
          style={shared.input}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete="new-password"
          placeholderTextColor={colors.muted}
          accessibilityLabel="Password"
        />
        {!!error && <Text style={shared.error}>{error}</Text>}
        <Pressable style={shared.button} onPress={submit} disabled={busy} accessibilityRole="button">
          {busy ? <ActivityIndicator color={colors.white} /> : <Text style={shared.buttonText}>Create account</Text>}
        </Pressable>
        <Pressable style={shared.buttonOutline} onPress={() => navigation.navigate('Login')} accessibilityRole="button">
          <Text style={shared.buttonOutlineText}>Back to sign in</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}
