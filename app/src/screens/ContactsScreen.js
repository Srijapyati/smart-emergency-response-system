import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { MAX_CONTACTS, addContact, removeContact, subscribeContacts } from '../services/incidents';
import { disableAutomaticSimSms, enableAutomaticSimSms, getSimSmsState } from '../services/simSms';
import { shared } from '../theme';

export default function ContactsScreen() {
  const [contacts, setContacts] = useState(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [simSmsEnabled, setSimSmsEnabled] = useState(false);
  const [simSmsBusy, setSimSmsBusy] = useState(false);

  useEffect(
    () =>
      subscribeContacts(setContacts, (e) => {
        setContacts([]);
        setError(`Could not load contacts: ${e.message}`);
      }),
    []
  );

  useEffect(() => {
    getSimSmsState().then((state) => setSimSmsEnabled(state.enabled)).catch(() => setSimSmsEnabled(false));
  }, []);

  async function onToggleSimSms() {
    setError('');
    setSimSmsBusy(true);
    try {
      if (simSmsEnabled) {
        await disableAutomaticSimSms();
        setSimSmsEnabled(false);
      } else {
        const result = await enableAutomaticSimSms();
        setSimSmsEnabled(result.enabled);
        if (result.error) setError(result.error);
      }
    } catch (e) {
      setError('Could not update Android SMS permission: ' + e.message);
    } finally {
      setSimSmsBusy(false);
    }
  }

  async function onAdd() {
    setError('');
    if ((contacts || []).length >= MAX_CONTACTS) {
      setError(`You can save up to ${MAX_CONTACTS} contacts. Remove one first.`);
      return;
    }
    if (!name.trim()) {
      setError('Enter a name.');
      return;
    }
    if (!phone.trim()) {
      setError('Enter a phone number with its country code.');
      return;
    }
    try {
      await addContact(name.trim(), phone.trim());
      setName('');
      setPhone('');
    } catch (e) {
      setError(`Could not save the contact: ${e.message}`);
    }
  }

  async function onRemove(id) {
    setError('');
    try {
      await removeContact(id);
    } catch (e) {
      setError(`Could not remove the contact: ${e.message}`);
    }
  }

  return (
    <ScrollView style={shared.screen} contentContainerStyle={shared.content}>
      <View style={shared.card}>
        <Text style={shared.title}>Emergency contacts</Text>
        <Text style={shared.muted}>
          Up to three contacts can receive an SMS when you send an SOS or miss a Safe Walk check-in. The signed-in Android app sends from this phone's SIM after you enable automatic SMS. The phone must be online; a submitted SMS is not proof of carrier delivery.
        </Text>
        {Platform.OS === 'android' ? (
          <View style={{ gap: 8, marginTop: 12, marginBottom: 8 }}>
            <Text style={shared.heading}>Automatic SMS from this Android phone</Text>
            <Text style={shared.muted}>{simSmsEnabled ? 'Enabled. SOS messages will use this phone SIM when it receives the task.' : 'Enable this phone to send SOS messages automatically from its SIM.'}</Text>
            <Pressable style={simSmsEnabled ? shared.buttonOutline : shared.button} onPress={onToggleSimSms} disabled={simSmsBusy} accessibilityRole="button">
              <Text style={simSmsEnabled ? shared.buttonOutlineText : shared.buttonText}>{simSmsBusy ? 'Please wait…' : simSmsEnabled ? 'Disable automatic SIM SMS' : 'Enable automatic SMS from this phone'}</Text>
            </Pressable>
          </View>
        ) : (
          <Text style={[shared.muted, { marginTop: 12 }]}>Install and sign in to the Android app, then enable SIM SMS in Contacts to send automatically.</Text>
        )}
        <Text style={shared.inputLabel}>Contact name</Text>
        <TextInput
          style={shared.input}
          value={name}
          onChangeText={setName}
          accessibilityLabel="Contact name"
        />
        <Text style={shared.inputLabel}>Phone number with country code</Text>
        <TextInput
          style={shared.input}
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          accessibilityLabel="Contact phone number"
        />
        {!!error && <Text style={shared.error}>{error}</Text>}
        <Pressable style={shared.button} onPress={onAdd} accessibilityRole="button">
          <Text style={shared.buttonText}>Add contact</Text>
        </Pressable>
      </View>

      {contacts === null && <ActivityIndicator size="large" />}
      {contacts && contacts.length === 0 && <Text style={shared.muted}>No contacts saved yet.</Text>}
      {contacts &&
        contacts.map((c) => (
          <View key={c.id} style={[shared.card, shared.row, { justifyContent: 'space-between' }]}>
            <View>
              <Text style={shared.heading}>{c.name}</Text>
              <Text style={shared.muted}>{c.phone}</Text>
            </View>
            <Pressable
              style={shared.buttonOutline}
              onPress={() => onRemove(c.id)}
              accessibilityRole="button"
              accessibilityLabel={`Remove ${c.name}`}
            >
              <Text style={shared.buttonOutlineText}>Remove</Text>
            </Pressable>
          </View>
        ))}
    </ScrollView>
  );
}
