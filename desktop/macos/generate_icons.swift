import Cocoa
import CoreGraphics
import Foundation

// swift desktop/macos/generate_icons.swift [--export]
let cs = CGColorSpace(name: CGColorSpace.sRGB)!

func rgba(_ r: CGFloat, _ g: CGFloat, _ b: CGFloat, _ a: CGFloat = 1.0) -> CGColor {
    CGColor(colorSpace: cs, components: [r, g, b, a])!
}

func squirclePath(in rect: CGRect, radius: CGFloat) -> CGPath {
    CGPath(roundedRect: rect, cornerWidth: radius, cornerHeight: radius, transform: nil)
}

func resized(_ img: CGImage, to px: Int) -> CGImage {
    let alpha: CGImageAlphaInfo = img.alphaInfo == .noneSkipLast ? .noneSkipLast : .premultipliedLast
    let ctx = CGContext(
        data: nil, width: px, height: px,
        bitsPerComponent: 8, bytesPerRow: 0, space: cs,
        bitmapInfo: alpha.rawValue
    )!
    ctx.interpolationQuality = .high
    ctx.draw(img, in: CGRect(x: 0, y: 0, width: px, height: px))
    return ctx.makeImage()!
}

struct Icon: Decodable { let id, name, tier: String }

let root = URL(fileURLWithPath: CommandLine.arguments.dropFirst().first(where: { !$0.hasPrefix("--") }) ?? FileManager.default.currentDirectoryPath)
let fm = FileManager.default
let mac = root.appendingPathComponent("desktop/macos")
let dock = mac.appendingPathComponent("icons")
let web = root.appendingPathComponent("attune/web/assets/icons")
let mobile = root.appendingPathComponent("mobile/www")
let mobileIcons = mobile.appendingPathComponent("icons")
let design = root.appendingPathComponent("design/icons")
let catalog = try String(contentsOf: web.appendingPathComponent("catalog.json"), encoding: .utf8)
let collection = try JSONDecoder().decode([Icon].self, from: Data(catalog.utf8))
let defaultId = collection[0].id
for dir in [dock, web, mobileIcons] {
    try fm.createDirectory(at: dir, withIntermediateDirectories: true)
}

let exportDir = root.appendingPathComponent("dist/Attune-Moonriver")
let exportFiles = CommandLine.arguments.contains("--export")
if exportFiles {
    for folder in ["Original", "PNG", "Dock"] {
        try fm.createDirectory(at: exportDir.appendingPathComponent(folder), withIntermediateDirectories: true)
    }
}

// Each variant has its own contours. Keep the original file format for downloads.
func artworkURL(for icon: Icon) -> URL {
    let source = design.appendingPathComponent(icon.id)
    return source.appendingPathExtension("png")
}

func renderMaster(_ art: NSImage, dockFace: Bool) -> CGImage {
    let size = 2048
    let alpha: CGImageAlphaInfo = dockFace ? .premultipliedLast : .noneSkipLast
    let ctx = CGContext(data: nil, width: size, height: size, bitsPerComponent: 8,
                        bytesPerRow: 0, space: cs, bitmapInfo: alpha.rawValue)!
    ctx.interpolationQuality = .high
    ctx.scaleBy(x: 2, y: 2)
    let frame = CGRect(x: 0, y: 0, width: 1024, height: 1024)
    let card = dockFace ? frame.insetBy(dx: 100, dy: 100) : frame
    let path = squirclePath(in: card, radius: 186)
    if dockFace {
        ctx.saveGState()
        ctx.setShadow(offset: CGSize(width: 0, height: -22), blur: 48, color: rgba(0, 0, 0, 0.34))
        ctx.addPath(path)
        ctx.setFillColor(rgba(0, 0, 0))
        ctx.fillPath()
        ctx.restoreGState()
        ctx.addPath(path)
        ctx.clip()
    }
    NSGraphicsContext.saveGraphicsState()
    NSGraphicsContext.current = NSGraphicsContext(cgContext: ctx, flipped: false)
    art.draw(in: card, from: .zero, operation: .sourceOver, fraction: 1)
    NSGraphicsContext.restoreGraphicsState()
    if dockFace {
        ctx.addPath(path)
        ctx.setLineWidth(4)
        ctx.setStrokeColor(rgba(1, 1, 1, 0.25))
        ctx.strokePath()
    }
    return ctx.makeImage()!
}

func png(_ image: CGImage) -> Data {
    let encoded = NSMutableData()
    let dst = CGImageDestinationCreateWithData(encoded, "public.png" as CFString, 1, nil)!
    CGImageDestinationAddImage(dst, image, nil)
    precondition(CGImageDestinationFinalize(dst))
    return encoded as Data
}

func exportDefault(_ full: CGImage, _ app: CGImage) throws {
    try png(resized(full, to: 1024)).write(to: mobile.appendingPathComponent("icon.png"))
    for size in [192, 512] {
        try png(resized(full, to: size)).write(to: web.appendingPathComponent("app-\(size).png"))
    }
    let set = fm.temporaryDirectory.appendingPathComponent(UUID().uuidString + ".iconset")
    try fm.createDirectory(at: set, withIntermediateDirectories: false)
    defer { try? fm.removeItem(at: set) }
    for pt in [16, 32, 128, 256, 512] {
        for scale in [1, 2] {
            let suffix = scale == 1 ? "" : "@2x"
            let dest = set.appendingPathComponent("icon_\(pt)x\(pt)\(suffix).png")
            try png(resized(app, to: pt * scale)).write(to: dest)
        }
    }
    let tool = Process()
    tool.executableURL = URL(fileURLWithPath: "/usr/bin/iconutil")
    tool.arguments = ["-c", "icns", set.path, "-o", mac.appendingPathComponent("AppIcon.icns").path]
    try tool.run()
    tool.waitUntilExit()
    precondition(tool.terminationStatus == 0, "Failed to create AppIcon.icns")

    // ICO has one 16-byte directory entry per PNG. Windows uses 0 for 256 px.
    let sizes = [16, 24, 32, 48, 64, 128, 256]
    var ico = Data([0, 0, 1, 0, UInt8(sizes.count), 0])
    var payload = Data()
    for size in sizes {
        let image = png(resized(app, to: size))
        let edge = UInt8(truncatingIfNeeded: size)
        ico.append(contentsOf: [edge, edge, 0, 0, 1, 0, 32, 0])
        for value in [image.count, 6 + 16 * sizes.count + payload.count] {
            withUnsafeBytes(of: UInt32(value).littleEndian) { ico.append(contentsOf: $0) }
        }
        payload.append(image)
    }
    ico.append(payload)
    try ico.write(to: root.appendingPathComponent("desktop/windows/icon.ico"))
}

// Build an independent Xcode catalogue from the same full-resolution masters.
// Do not regenerate Android, desktop or web files during an iOS build.
if let target = CommandLine.arguments.first(where: { $0.hasPrefix("--ios-assets=") }) {
    let assets = URL(fileURLWithPath: String(target.dropFirst("--ios-assets=".count)))
    let template = assets.appendingPathComponent("AppIcon.appiconset/Contents.json")
    let manifest = try Data(contentsOf: template)
    let json = try JSONSerialization.jsonObject(with: manifest) as? [String:Any]
    guard let images = json?["images"] as? [[String:Any]], images.count == 1,
          let name = images[0]["filename"] as? String, images[0]["size"] as? String == "1024x1024" else {
        fatalError("Expected a single universal 1024-point app icon")
    }
    for icon in collection.dropFirst() {
        try autoreleasepool {
            let folder = assets.appendingPathComponent(icon.id + ".appiconset")
            try fm.createDirectory(at: folder, withIntermediateDirectories: true)
            let source = try Data(contentsOf: artworkURL(for: icon))
            guard let art = NSImage(data: source), art.size.width == art.size.height else {
                fatalError("Missing iOS artwork for \(icon.id)")
            }
            try manifest.write(to: folder.appendingPathComponent("Contents.json"))
            let master = renderMaster(art, dockFace: false)
            try png(resized(master, to: 1024)).write(to: folder.appendingPathComponent(name))
        }
    }
    print("Packaged \(collection.count) iPhone and iPad icons")
    exit(0)
}

for (index, icon) in collection.enumerated() {
    try autoreleasepool {
        let source = artworkURL(for: icon)
        let data = try Data(contentsOf: source)
        guard let art = NSImage(data: data), art.size.width == art.size.height else {
            fatalError("Expected square artwork for \(icon.id)")
        }
        let full = renderMaster(art, dockFace: false)
        let app = resized(renderMaster(art, dockFace: true), to: 1024)
        if exportFiles {
            let base = String(format: "%02d", index + 1) + "-" + icon.name
            let folder = "Original"
            try data.write(to: exportDir.appendingPathComponent("\(folder)/\(base).\(source.pathExtension)"))
            try png(resized(full, to: 1024)).write(to: exportDir.appendingPathComponent("PNG/\(base).png"))
            try png(app).write(to: exportDir.appendingPathComponent("Dock/\(base).png"))
        }
        let thumb = png(resized(full, to: 256))
        try thumb.write(to: web.appendingPathComponent(icon.id + ".png"))
        try thumb.write(to: mobileIcons.appendingPathComponent(icon.id + ".png"))
        try png(app).write(to: dock.appendingPathComponent(icon.id + ".png"))
        if icon.id == defaultId { try exportDefault(full, app) }
        print("Rendered \(icon.id)")
    }
}
if exportFiles {
    let template = try String(contentsOf: design.appendingPathComponent("gallery.template.html"), encoding: .utf8)
    let gallery = template.replacingOccurrences(of: "__ATTUNE_ICON_CATALOG__",
        with: catalog.replacingOccurrences(of: "<", with: "\\u003c"))
    try gallery.write(to: exportDir.appendingPathComponent("index.html"), atomically: true, encoding: .utf8)
}

let mobileCatalog = "/* Generated by desktop/macos/generate_icons.swift */\nwindow.ATTUNE_ICONS = " +
                    catalog.trimmingCharacters(in: .whitespacesAndNewlines) + ";\n"
try mobileCatalog.write(to: mobileIcons.appendingPathComponent("catalog.js"), atomically: true, encoding: .utf8)
