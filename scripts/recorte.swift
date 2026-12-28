// Recorta o sujeito principal de cada quadro (Vision do macOS). uso: recorte entrada/ saida/
import Vision
import CoreImage
import Foundation
import ImageIO
import UniformTypeIdentifiers
let a = CommandLine.arguments, fm = FileManager.default, ctx = CIContext()
let arqs = try! fm.contentsOfDirectory(atPath: a[1]).filter { $0.hasSuffix(".png") || $0.hasSuffix(".jpg") }.sorted()
var n = 0
for f in arqs { autoreleasepool {
  let url = URL(fileURLWithPath: a[1] + "/" + f), img = CIImage(contentsOf: url)!
  let h = VNImageRequestHandler(ciImage: img), r = VNGenerateForegroundInstanceMaskRequest()
  var fora = CIImage(color: .black).cropped(to: img.extent)
  if (try? h.perform([r])) != nil, let o = r.results?.first {
    // fica só com a instância mais vermelha: a arara
    var melhor = -1.0, qual: IndexSet = []
    for i in o.allInstances {
      guard let mb = try? o.generateScaledMaskForImage(forInstances: IndexSet(integer: i), from: h) else { continue }
      let m = CIImage(cvPixelBuffer: mb), zero = CIImage(color: .black).cropped(to: img.extent)
      let rec = img.applyingFilter("CIBlendWithMask", parameters: ["inputBackgroundImage": zero, "inputMaskImage": m])
      func media(_ c: CIImage) -> [Double] { var p = [Float](repeating: 0, count: 4); let e = c.applyingFilter("CIAreaAverage", parameters: ["inputExtent": CIVector(cgRect: img.extent)]); ctx.render(e, toBitmap: &p, rowBytes: 16, bounds: CGRect(x: 0, y: 0, width: 1, height: 1), format: .RGBAf, colorSpace: nil); return p.map(Double.init) }
      let c = media(rec), nota = c[0] - 0.5 * (c[1] + c[2]) + 0.15 * max(0, c[2] - c[1])
      if nota > melhor { melhor = nota; qual = IndexSet(integer: i) }
    }
    if melhor > 0.002, let mb = try? o.generateScaledMaskForImage(forInstances: qual, from: h) { fora = CIImage(cvPixelBuffer: mb); n += 1 }
  }
  let cg = ctx.createCGImage(fora, from: img.extent, format: .L8, colorSpace: CGColorSpace(name: CGColorSpace.linearGray)!)!
  let d = CGImageDestinationCreateWithURL(URL(fileURLWithPath: a[2] + "/" + (f as NSString).deletingPathExtension + ".png") as CFURL, UTType.png.identifier as CFString, 1, nil)!
  CGImageDestinationAddImage(d, cg, nil); CGImageDestinationFinalize(d)
} }
print("quadros", arqs.count, "com arara", n)
