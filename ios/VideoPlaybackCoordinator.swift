import Foundation

final class VideoPlaybackCoordinator {
  static let shared = VideoPlaybackCoordinator()
  private init() {}

  weak var current: NativeVideoView?

  func requestPlay(_ view: NativeVideoView) {
    if current !== view {
      current?.pause()
      current = view
      view.play()
    }
  }

  func stopAll() {
    current?.pause()
    current = nil
  }
}
