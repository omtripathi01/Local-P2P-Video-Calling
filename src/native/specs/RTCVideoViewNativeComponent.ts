import type { CodegenTypes, HostComponent, ViewProps } from 'react-native';
import { codegenNativeComponent } from 'react-native';

/**
 * The native view that draws video.
 *
 * A video frame is megabytes of pixels, many times a second. It never crosses the
 * bridge: Kotlin draws it straight onto this view's surface. JavaScript only places
 * the view and says which video it shows.
 *
 * The file name must end in `NativeComponent`: Codegen finds component specs by name.
 * Screens do not use this file directly. They use the wrapper `@/native` exports.
 */
export interface NativeProps extends ViewProps {
  /** Which video to draw: this phone's camera, or the other phone's. */
  streamType?: CodegenTypes.WithDefault<'local' | 'remote', 'remote'>;
  /** Flip the picture left to right, as a mirror does. Used for the front camera preview. */
  mirror?: boolean;
  /** 'cover' fills the view and crops the picture. 'contain' shows the whole picture. */
  objectFit?: CodegenTypes.WithDefault<'cover' | 'contain', 'cover'>;
  /** Draw above another video view. Needed for the small preview that sits on the big one. */
  overlay?: boolean;
}

export default codegenNativeComponent<NativeProps>('RTCVideoView') as HostComponent<NativeProps>;
