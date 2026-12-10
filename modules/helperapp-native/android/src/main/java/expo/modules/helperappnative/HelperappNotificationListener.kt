package expo.modules.helperappnative

import android.app.Notification
import android.app.RemoteInput
import android.content.ClipData
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.provider.Settings
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import org.json.JSONArray
import org.json.JSONObject

data class StoredWhatsAppNotification(
  val key: String,
  val sender: String,
  val text: String,
  val postedAt: Double,
  val canReply: Boolean
) {
  fun toMap(): Map<String, Any> = mapOf(
    "key" to key,
    "sender" to sender,
    "text" to text,
    "postedAt" to postedAt,
    "canReply" to canReply
  )
}

/**
 * Captures WhatsApp notifications and can reply through their RemoteInput
 * action. Enabled by the user in Android's notification-access settings.
 */
class HelperappNotificationListener : NotificationListenerService() {
  override fun onListenerConnected() {
    instance = this
  }

  override fun onListenerDisconnected() {
    if (instance === this) {
      instance = null
    }
  }

  override fun onNotificationPosted(sbn: StatusBarNotification) {
    if (sbn.packageName != WHATSAPP_PACKAGE) return
    val notification = sbn.notification ?: return
    // Group summaries carry no message text of their own.
    if (notification.flags and Notification.FLAG_GROUP_SUMMARY != 0) return

    val extras = notification.extras ?: return
    val title = extras.getCharSequence(Notification.EXTRA_TITLE)?.toString()?.trim().orEmpty()
    val text = extras.getCharSequence(Notification.EXTRA_TEXT)?.toString()?.trim().orEmpty()
    if (title.isEmpty() && text.isEmpty()) return

    store(
      this,
      StoredWhatsAppNotification(
        key = sbn.key,
        sender = title.ifEmpty { "WhatsApp" },
        text = text,
        postedAt = sbn.postTime.toDouble(),
        canReply = findReplyAction(notification) != null
      )
    )
  }

  /** Sends a text reply to an active notification. Returns a RESULT_* string. */
  fun reply(key: String, message: String): String {
    val sbn = activeNotifications?.firstOrNull { it.key == key } ?: return RESULT_NOT_FOUND
    val action = findReplyAction(sbn.notification) ?: return RESULT_NO_REPLY_ACTION
    val remoteInput = action.remoteInputs?.firstOrNull { it.allowFreeFormInput }
      ?: return RESULT_NO_REPLY_ACTION

    val intent = Intent().apply {
      clipData = ClipData.newPlainText("helperapp-reply", message)
    }
    val results = Bundle().apply {
      putCharSequence(remoteInput.resultKey, message)
    }
    RemoteInput.addResultsToIntent(arrayOf(remoteInput), intent, results)

    return try {
      action.actionIntent.send(this, 0, intent)
      RESULT_SENT
    } catch (e: Exception) {
      RESULT_FAILED
    }
  }

  companion object {
    @Volatile
    var instance: HelperappNotificationListener? = null
      private set

    const val RESULT_SENT = "sent"
    const val RESULT_NOT_FOUND = "not-found"
    const val RESULT_NO_REPLY_ACTION = "no-reply-action"
    const val RESULT_FAILED = "failed"

    private const val WHATSAPP_PACKAGE = "com.whatsapp"
    private const val PREFS = "helperapp_notifications"
    private const val PREFS_KEY = "items"
    private const val MAX_ITEMS = 30

    private val lock = Any()

    /**
     * FRAGILE BOUNDARY - Android has no public API for "is my listener
     * enabled", so we read the secure setting. Keep it here.
     */
    fun hasAccess(context: Context): Boolean {
      val enabled = Settings.Secure.getString(
        context.contentResolver,
        "enabled_notification_listeners"
      ) ?: return false
      val component = ComponentName(context, HelperappNotificationListener::class.java)
        .flattenToString()
      return enabled.split(':').any {
        it.equals(component, ignoreCase = true) ||
          it.startsWith(context.packageName, ignoreCase = true)
      }
    }

    fun load(context: Context): List<StoredWhatsAppNotification> {
      val raw = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        .getString(PREFS_KEY, null) ?: return emptyList()
      return try {
        val array = JSONArray(raw)
        val items = ArrayList<StoredWhatsAppNotification>(array.length())
        for (index in 0 until array.length()) {
          val item = array.optJSONObject(index) ?: continue
          items.add(
            StoredWhatsAppNotification(
              key = item.optString("key"),
              sender = item.optString("sender"),
              text = item.optString("text"),
              postedAt = item.optDouble("postedAt", 0.0),
              canReply = item.optBoolean("canReply", false)
            )
          )
        }
        items
      } catch (e: Exception) {
        emptyList()
      }
    }

    fun clear(context: Context) {
      synchronized(lock) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
          .edit()
          .remove(PREFS_KEY)
          .apply()
      }
    }

    private fun store(context: Context, item: StoredWhatsAppNotification) {
      synchronized(lock) {
        val others = load(context).filter { it.key != item.key }
        val updated = (listOf(item) + others).take(MAX_ITEMS)
        val array = JSONArray()
        updated.forEach { entry ->
          array.put(
            JSONObject().apply {
              put("key", entry.key)
              put("sender", entry.sender)
              put("text", entry.text)
              put("postedAt", entry.postedAt)
              put("canReply", entry.canReply)
            }
          )
        }
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
          .edit()
          .putString(PREFS_KEY, array.toString())
          .apply()
      }
    }

    private fun findReplyAction(notification: Notification): Notification.Action? =
      notification.actions?.firstOrNull { action ->
        action.remoteInputs?.any { it.allowFreeFormInput } == true
      }
  }
}
