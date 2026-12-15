// Finds the faces (and, failing that, the people) in photos, with Apple's
// Vision framework, so the site can crop around them instead of through them.
//
//   swift scripts/faces.swift photo1.jpg photo2.jpg ...
//
// Prints one line of JSON per photo:
//   {"file": "...", "faces": [[x, y, w, h], ...], "people": [[x, y, w, h], ...]}
// Boxes are fractions of the photo as it is shown (its orientation applied),
// measured from the top left. macOS only; scripts/faces.mjs runs it.

import Foundation
import ImageIO
import Vision

func orientation(of url: URL) -> CGImagePropertyOrientation {
  guard let source = CGImageSourceCreateWithURL(url as CFURL, nil),
    let props = CGImageSourceCopyPropertiesAtIndex(source, 0, nil) as? [CFString: Any],
    let raw = props[kCGImagePropertyOrientation] as? UInt32,
    let value = CGImagePropertyOrientation(rawValue: raw)
  else { return .up }
  return value
}

func boxes(_ observations: [VNDetectedObjectObservation]?) -> [[Double]] {
  (observations ?? []).map { o in
    let b = o.boundingBox  // Vision measures from the bottom left
    return [b.minX, 1 - b.maxY, b.width, b.height].map { (Double($0) * 1000).rounded() / 1000 }
  }
}

for path in CommandLine.arguments.dropFirst() {
  let url = URL(fileURLWithPath: path)
  let handler = VNImageRequestHandler(url: url, orientation: orientation(of: url))
  let faces = VNDetectFaceRectanglesRequest()
  let people = VNDetectHumanRectanglesRequest()
  people.upperBodyOnly = false
  try? handler.perform([faces, people])
  let line: [String: Any] = ["file": path, "faces": boxes(faces.results), "people": boxes(people.results)]
  if let data = try? JSONSerialization.data(withJSONObject: line), let text = String(data: data, encoding: .utf8) {
    print(text)
  }
}
