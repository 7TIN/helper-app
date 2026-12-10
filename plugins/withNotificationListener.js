const { withAndroidManifest } = require('@expo/config-plugins');

const SERVICE_NAME = 'expo.modules.helperappnative.HelperappNotificationListener';

/**
 * Declares the WhatsApp notification listener from the native module.
 * The service is protected by BIND_NOTIFICATION_LISTENER_SERVICE, a
 * system-only permission, and is only bound after the user grants
 * notification access in Android settings.
 */
module.exports = function withNotificationListener(config) {
  return withAndroidManifest(config, (cfg) => {
    const application = cfg.modResults.manifest.application?.[0];
    if (!application) {
      throw new Error('[withNotificationListener] No <application> found in AndroidManifest.xml');
    }

    application.service = application.service || [];
    const already = application.service.some(
      (service) => service.$?.['android:name'] === SERVICE_NAME
    );

    if (!already) {
      application.service.push({
        $: {
          'android:name': SERVICE_NAME,
          'android:label': 'helperapp messages',
          'android:permission': 'android.permission.BIND_NOTIFICATION_LISTENER_SERVICE',
          'android:exported': 'true',
        },
        'intent-filter': [
          {
            action: [
              { $: { 'android:name': 'android.service.notification.NotificationListenerService' } },
            ],
          },
        ],
      });
    }

    return cfg;
  });
};
