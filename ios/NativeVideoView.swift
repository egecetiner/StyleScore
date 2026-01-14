import UIKit
import AVFoundation

class NativeVideoView: UIView {

  private var player: AVPlayer?
  private var layerPlayer: AVPlayerLayer?
  private var source: URL?

  override init(frame: CGRect) {
    super.init(frame: frame)
    clipsToBounds = true
    backgroundColor = .black
  }

  required init?(coder: NSCoder) {
    fatalError("init(coder:) has not been implemented")
  }

  func setSource(_ url: String) {
    guard let u = URL(string: url), u != source else { return }
    source = u

    player?.pause()
    player = AVPlayer(url: u)
    player?.isMuted = true

    let layer = AVPlayerLayer(player: player)
    layer.videoGravity = .resizeAspectFill
    layer.frame = bounds

    self.layer.sublayers?.forEach { $0.removeFromSuperlayer() }
    self.layer.addSublayer(layer)
    layerPlayer = layer
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    layerPlayer?.frame = bounds
  }

  func play() {
    player?.play()
  }

  func pause() {
    player?.pause()
  }

  func requestPlay() {
    VideoPlaybackCoordinator.shared.requestPlay(self)
  }
}
