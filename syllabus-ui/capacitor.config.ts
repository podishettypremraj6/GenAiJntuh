import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.jntuhsyllabus.studio',
  appName: 'JNTUH Syllabus Studio',
  webDir: 'dist/syllabus-ui/browser',
  server: {
    androidScheme: 'https'
  }
};

export default config;