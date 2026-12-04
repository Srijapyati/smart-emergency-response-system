import React, { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { resetPassword, signIn } from '../../services/auth';
import { colors, shared } from '../../theme';

export default function LoginScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function submit() {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await signIn(email, password);
    } catch (e) {
      setError(e.message || 'Could not sign in. Check your connection and credentials.');
      setBusy(false);
    }
  }

  async function forgotPassword() {
    setError('');
    setNotice('');
    try {
      await resetPassword(email);
      setNotice('Password reset email sent. Check your inbox and spam folder.');
    } catch (e) {
      setError(e.message || 'Could not send a password reset email.');
    }
  }

  return (
    <ScrollView style={shared.screen} contentContainerStyle={shared.content} keyboardShouldPersistTaps="handled">
      <View style={shared.card}>
        <Text style={shared.title}>Smart Emergency Response</Text>
        <Text style={shared.muted}>Sign in with your account.</Text>
        <Text style={shared.inputLabel}>Email address</Text>
        <TextInput
          style={shared.input}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          autoComplete="email"
          placeholderTextColor={colors.muted}
          accessibilityLabel="Email"
        />
        <Text style={shared.inputLabel}>Password</Text>
        <TextInput
          style={shared.input}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete="password"
          placeholderTextColor={colors.muted}
          accessibilityLabel="Password"
        />
        <Pressable style={shared.linkButton} onPress={forgotPassword} accessibilityRole="button">
          <Text style={shared.linkButtonText}>Forgot password?</Text>
        </Pressable>
        {!!error && <Text style={shared.error}>{error}</Text>}
        {!!notice && <Text style={shared.muted}>{notice}</Text>}
        <Pressable style={shared.button} onPress={submit} disabled={busy} accessibilityRole="button">
          {busy ? <ActivityIndicator color={colors.white} /> : <Text style={shared.buttonText}>Sign in</Text>}
        </Pressable>
        <Pressable style={shared.buttonOutline} onPress={() => navigation.navigate('Register')} accessibilityRole="button">
          <Text style={shared.buttonOutlineText}>Create an account</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}
