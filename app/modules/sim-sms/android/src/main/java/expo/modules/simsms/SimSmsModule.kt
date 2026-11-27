package expo.modules.simsms

import android.Manifest
import android.content.pm.PackageManager
import android.telephony.SmsManager
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class SimSmsModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("SimSms")

    AsyncFunction("sendTextMessage") { phoneNumber: String, message: String ->
      val context = appContext.reactContext
        ?: throw IllegalStateException("Android context is unavailable.")
      if (context.checkSelfPermission(Manifest.permission.SEND_SMS) != PackageManager.PERMISSION_GRANTED) {
        throw SecurityException("SMS permission is not granted.")
      }
      if (phoneNumber.isBlank() || message.isBlank()) {
        throw IllegalArgumentException("A destination phone number and message are required.")
      }

      @Suppress("DEPRECATION")
      val smsManager = SmsManager.getDefault()
      val parts = smsManager.divideMessage(message)
      smsManager.sendMultipartTextMessage(phoneNumber, null, parts, null, null)
      parts.size
    }
  }
}
