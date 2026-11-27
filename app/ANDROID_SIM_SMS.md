# Automatic SMS from an Android SIM

This prototype sends emergency contact SMS through the SIM in a signed-in Android phone. The phone needs internet access to receive the private push task, an active SIM and SMS service, and the user must enable SMS permission in the app. The SMS task contains only an incident ID; the phone fetches the contact numbers and message from the authenticated backend.

## Prepare and build the private APK

1. In a terminal, open the app folder: cd C:\Projects\smart-emergency\app
2. Install app dependencies with npm install.
3. Sign in to Expo and link this app to an EAS project with npx eas-cli login and npx eas-cli init. This fills in the EAS project ID in app.json.
4. In the Expo dashboard, add the app's EXPO_PUBLIC_FIREBASE_* values from .env.example and EXPO_PUBLIC_API_URL=https://smart-emergency-system-api.onrender.com as EAS build environment variables. These values are separate from Vercel and Render variables.
5. In Expo's Android credentials for the EAS project, configure Firebase Cloud Messaging V1 credentials for the same Firebase project. Remote push delivery needs this to wake the Android app.
6. Build the internal APK with npx eas-cli build -p android --profile preview.
7. Download the APK from the EAS build page and install it on the Android phone. If Android blocks installation, allow installs from the browser or file app used to open the APK.

## Enable the phone

1. Open the installed app and sign in to the same account that creates SOS incidents.
2. Accept the app's consent prompt and allow notifications.
3. Open Contacts and tap Enable automatic SMS from this phone. Allow SMS permission when Android asks.
4. Save emergency contacts with country code, for example +919812345678.
5. Keep the phone connected to the internet, signed in, and not force-stopped. On a dual-SIM phone, set the preferred SIM for SMS in Android settings.
6. Create a non-emergency test incident only with people who have agreed to receive a test SMS. Do not test with emergency services.

A status of queued means Expo accepted the push request. Submitted means Android handed the SMS to its messaging service; it does not prove the carrier delivered it. Background push can be delayed or missed, and Android may refuse the restricted SEND_SMS permission for a sideloaded APK. If the app reports permission denied, the SIM method cannot send on that phone/build. This prototype should not be the only way to contact help.
