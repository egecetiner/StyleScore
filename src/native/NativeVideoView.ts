import type { ViewProps } from 'react-native'
import codegenNativeComponent from 'react-native/Libraries/Utilities/codegenNativeComponent'

export interface NativeVideoViewProps extends ViewProps {
  source?: string
  shouldPlay?: boolean
}

export default codegenNativeComponent<NativeVideoViewProps>(
  'NativeVideoView'
)
