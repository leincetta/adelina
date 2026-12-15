// Lifts the main subject out of a photo, like touching and holding it in
// Photos, and saves it as a transparent PNG cropped to the subject. Used by
// figma-sync.mjs for photo booth shots (an object on a white background).
//
//   swift scripts/lift.swift in.jpg out.png
import Vision
import CoreImage

let args = CommandLine.arguments
let handler = VNImageRequestHandler(url: URL(fileURLWithPath: args[1]))
let request = VNGenerateForegroundInstanceMaskRequest()
try handler.perform([request])
guard let found = request.results?.first else {
  FileHandle.standardError.write("no subject found\n".data(using: .utf8)!)
  exit(1)
}
let buffer = try found.generateMaskedImage(ofInstances: found.allInstances, from: handler, croppedToInstancesExtent: true)
try CIContext().writePNGRepresentation(
  of: CIImage(cvPixelBuffer: buffer),
  to: URL(fileURLWithPath: args[2]),
  format: .RGBA8,
  colorSpace: CGColorSpace(name: CGColorSpace.sRGB)!
)
