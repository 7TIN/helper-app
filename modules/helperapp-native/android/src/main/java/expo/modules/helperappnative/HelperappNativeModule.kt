package expo.modules.helperappnative

import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.PowerManager
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Small native surface that React Native cannot do by itself:
 * default-launcher check, battery-optimization state and system settings intents.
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
      val ctx = context ?: return@Function
      val intent = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
        data = Uri.fromParts("package", ctx.packageName, null)
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      }
      ctx.startActivity(intent)
    }
  }

  private fun openSettings(action: String) {
    val ctx = context ?: return
    ctx.startActivity(Intent(action).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
  }
}
