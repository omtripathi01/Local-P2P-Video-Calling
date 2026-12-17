/**
 * Application entry point. Registers the root component with React Native.
 */
import { AppRegistry } from 'react-native';

import { App } from '@/app/App';

import { name as appName } from './app.json';

AppRegistry.registerComponent(appName, () => App);
