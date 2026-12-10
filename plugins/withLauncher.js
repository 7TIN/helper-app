const { withAndroidManifest } = require('@expo/config-plugins');

/**
 * Makes the app a valid Android launcher (Home app).
 *
 * Android only offers "set as default Home app" to activities that declare the
 * HOME intent filter. `singleTask` keeps one instance alive, so returning from
 * WhatsApp / YouTube with Back lands on the existing Home screen instead of
 * recreating it.
 */
module.exports = function withLauncher(config) {
  return withAndroidManifest(config, (cfg) => {
    const application = cfg.modResults.manifest.application?.[0];
    if (!application?.activity) {
      throw new Error('[withLauncher] No <activity> found in the generated AndroidManifest.xml');
    }

    const mainActivity = application.activity.find(
      (activity) => activity.$?.['android:name'] === '.MainActivity'
    );
    if (!mainActivity) {
      throw new Error('[withLauncher] MainActivity not found in AndroidManifest.xml');
    }

    mainActivity.$['android:launchMode'] = 'singleTask';
    mainActivity['intent-filter'] = mainActivity['intent-filter'] || [];

    const alreadyHome = mainActivity['intent-filter'].some((filter) =>
      (filter.category || []).some(
        (category) => category.$?.['android:name'] === 'android.intent.category.HOME'
      )
    );

    if (!alreadyHome) {
      mainActivity['intent-filter'].push({
        action: [{ $: { 'android:name': 'android.intent.action.MAIN' } }],
        category: [
          { $: { 'android:name': 'android.intent.category.HOME' } },
          { $: { 'android:name': 'android.intent.category.DEFAULT' } },
        ],
      });
    }

    return cfg;
  });
};
