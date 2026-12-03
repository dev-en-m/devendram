const { withGradleProperties, withAppBuildGradle } = require("expo/config-plugins");

const SETTINGS = {
  "org.gradle.caching": "true",
  "org.gradle.parallel": "true",
  "org.gradle.daemon": "true",
  "org.gradle.jvmargs": "-Xmx2048m -XX:MaxMetaspaceSize=1024m",
};

const SIGNING = `    signingConfigs {
        release {
            if (project.hasProperty('RELEASE_STORE_FILE')) {
                storeFile file(RELEASE_STORE_FILE)
                storePassword RELEASE_STORE_PASSWORD
                keyAlias RELEASE_KEY_ALIAS
                keyPassword RELEASE_KEY_PASSWORD
            }
        }
`;

function setProperties(config) {
  return withGradleProperties(config, (c) => {
    for (const [key, value] of Object.entries(SETTINGS)) {
      c.modResults = c.modResults.filter((i) => i.key !== key);
      c.modResults.push({ type: "property", key, value });
    }
    return c;
  });
}

function setSigning(config) {
  return withAppBuildGradle(config, (c) => {
    let src = c.modResults.contents;
    if (src.includes("RELEASE_STORE_FILE")) return c;
    src = src.replace("    signingConfigs {\n", SIGNING);
    src = src.replace(
      /(release \{[^}]*?)signingConfig signingConfigs\.debug/,
      "$1signingConfig project.hasProperty('RELEASE_STORE_FILE') ? signingConfigs.release : signingConfigs.debug"
    );
    c.modResults.contents = src;
    return c;
  });
}

module.exports = (config) => setSigning(setProperties(config));
