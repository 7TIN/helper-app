package expo.modules.helperappnative

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.PowerManager
import android.provider.ContactsContract
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Native surface that React Native cannot do by itself:
 * WhatsApp call intents, notification access, default-launcher checks and
 * system settings intents.
 */
class HelperappNativeModule : Module() {
  private val context: Context?
    get() = appContext.reactContext

  override fun definition() = ModuleDefinition {
    Name("HelperappNative")

    Function("isDefaultLauncher") {
      val ctx = context ?: return@Function false
      val homeIntent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME)
      @Suppress("DEPRECATION")
      val resolved = ctx.packageManager.resolveActivity(homeIntent, PackageManager.MATCH_DEFAULT_ONLY)
      resolved?.activityInfo?.packageName == ctx.packageName
    }

    Function("isIgnoringBatteryOptimizations") {
      val ctx = context ?: return@Function false
      val powerManager = ctx.getSystemService(Context.POWER_SERVICE) as? PowerManager
      powerManager?.isIgnoringBatteryOptimizations(ctx.packageName) ?: false
    }

    Function("openHomeSettings") {
      openSettings(Settings.ACTION_HOME_SETTINGS)
    }

    Function("openBatteryOptimizationSettings") {
      openSettings(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)
    }

    Function("openNotificationAccessSettings") {
      openSettings(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)
    }

    Function("openAppSettings") {
      val ctx = context ?: return@Function null
      val intent = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
        data = Uri.fromParts("package", ctx.packageName, null)
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      }
      ctx.startActivity(intent)
    }

    // ---- Phase 2: one-tap WhatsApp voice / video call ----

    AsyncFunction("startWhatsAppCall") { phone: String, video: Boolean ->
      startWhatsAppCall(phone, video)
    }

    // ---- Phase 4: WhatsApp notifications ----

    Function("hasNotificationAccess") {
      val ctx = context ?: return@Function false
      HelperappNotificationListener.hasAccess(ctx)
    }

    AsyncFunction("getWhatsAppNotifications") {
      val ctx = context ?: return@AsyncFunction listOf<Map<String, Any>>()
      HelperappNotificationListener.load(ctx).map { it.toMap() }
    }

    AsyncFunction("replyToNotification") { key: String, message: String ->
      val service = HelperappNotificationListener.instance
        ?: return@AsyncFunction "no-service"
      service.reply(key, message)
    }

    Function("clearWhatsAppNotifications") {
      val ctx = context ?: return@Function null
      HelperappNotificationListener.clear(ctx)
    }
  }

  private fun openSettings(action: String) {
    val ctx = context ?: return
    ctx.startActivity(Intent(action).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
  }

  /**
   * FRAGILE BOUNDARY - WhatsApp has no public call API.
   *
   * WhatsApp stores one ContactsContract.Data row per callable contact:
   *   voice: vnd.android.cursor.item/vnd.com.whatsapp.voip.call
   *   video: vnd.android.cursor.item/vnd.com.whatsapp.video.call
   * Opening content://com.android.contacts/data/<id> with that mimetype and
   * package com.whatsapp starts the call. If WhatsApp changes this, patch only
   * this function and findCallDataId().
   */
  private fun startWhatsAppCall(phone: String, video: Boolean): String {
    val ctx = context ?: return RESULT_FAILED

    if (ctx.checkSelfPermission(Manifest.permission.READ_CONTACTS) != PackageManager.PERMISSION_GRANTED) {
      return RESULT_PERMISSION_DENIED
    }
    if (!isPackageInstalled(ctx, WHATSAPP_PACKAGE)) {
      return RESULT_WHATSAPP_MISSING
    }

    val mimeType = if (video) VIDEO_CALL_MIME_TYPE else VOICE_CALL_MIME_TYPE
    val dataId = findCallDataId(ctx, phone, mimeType) ?: return RESULT_CONTACT_NOT_FOUND

    val intent = Intent(Intent.ACTION_VIEW).apply {
      setDataAndType(Uri.parse("content://com.android.contacts/data/$dataId"), mimeType)
      setPackage(WHATSAPP_PACKAGE)
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    }

    return try {
      ctx.startActivity(intent)
      RESULT_STARTED
    } catch (e: Exception) {
      RESULT_FAILED
    }
  }

  /**
   * Matches the phone number against the string columns of WhatsApp's call
   * data rows. We scan all DATA columns instead of assuming one, because the
   * column that holds the number is undocumented and differs between versions.
   */
  private fun findCallDataId(ctx: Context, phone: String, mimeType: String): Long? {
    val target = phone.filter { it.isDigit() }.takeLast(10)
    if (target.length < 7) return null

    ctx.contentResolver.query(
      ContactsContract.Data.CONTENT_URI,
      CALL_DATA_PROJECTION,
      "${ContactsContract.Data.MIMETYPE} = ?",
      arrayOf(mimeType),
      null
    )?.use { cursor ->
      val idColumn = cursor.getColumnIndexOrThrow(ContactsContract.Data._ID)
      while (cursor.moveToNext()) {
        val dataId = cursor.getLong(idColumn)
        for (column in 0 until cursor.columnCount) {
          if (column == idColumn) continue
          val digits = cursor.getString(column)?.filter { it.isDigit() } ?: continue
          if (digits.contains(target)) return dataId
        }
      }
    }
    return null
  }

  @Suppress("DEPRECATION")
  private fun isPackageInstalled(ctx: Context, packageName: String): Boolean =
    try {
      ctx.packageManager.getPackageInfo(packageName, 0)
      true
    } catch (e: PackageManager.NameNotFoundException) {
      false
    }

  private companion object {
    const val WHATSAPP_PACKAGE = "com.whatsapp"
    const val VOICE_CALL_MIME_TYPE = "vnd.android.cursor.item/vnd.com.whatsapp.voip.call"
    const val VIDEO_CALL_MIME_TYPE = "vnd.android.cursor.item/vnd.com.whatsapp.video.call"

    const val RESULT_STARTED = "started"
    const val RESULT_PERMISSION_DENIED = "permission-denied"
    const val RESULT_CONTACT_NOT_FOUND = "contact-not-found"
    const val RESULT_WHATSAPP_MISSING = "whatsapp-missing"
    const val RESULT_FAILED = "failed"

    val CALL_DATA_PROJECTION = arrayOf(
      ContactsContract.Data._ID,
      ContactsContract.Data.DATA1,
      ContactsContract.Data.DATA2,
      ContactsContract.Data.DATA3,
      ContactsContract.Data.DATA4,
      ContactsContract.Data.DATA5,
      ContactsContract.Data.DATA6,
      ContactsContract.Data.DATA7,
      ContactsContract.Data.DATA8,
      ContactsContract.Data.DATA9,
      ContactsContract.Data.DATA10,
      ContactsContract.Data.DATA11,
      ContactsContract.Data.DATA12,
      ContactsContract.Data.DATA13,
      ContactsContract.Data.DATA14
    )
  }
}
