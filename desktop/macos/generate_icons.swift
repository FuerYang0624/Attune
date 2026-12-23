import Cocoa
import CoreGraphics

// ============================================================================
// Attune (知音) — Unified Minimalist Single-Line "高山流水 · 听涛细弦"
// Apple-HIG Supersampled Vector Icon Studio (9 Refined Line-Art Editions)
// ============================================================================

let cs = CGColorSpaceCreateDeviceRGB()

func rgba(_ r: CGFloat, _ g: CGFloat, _ b: CGFloat, _ a: CGFloat = 1.0) -> CGColor {
    CGColor(colorSpace: cs, components: [r, g, b, a])!
}

func hex(_ h: UInt32, _ a: CGFloat = 1.0) -> CGColor {
    let r = CGFloat((h >> 16) & 0xFF) / 255.0
    let g = CGFloat((h >> 8) & 0xFF) / 255.0
    let b = CGFloat(h & 0xFF) / 255.0
    return rgba(r, g, b, a)
}

struct AttuneZenTheme {
    let id: String
    let bgTop: CGColor
    let bgBot: CGColor
    let ambientGlow: CGColor
    let moonColor: CGColor
    let sealColor: CGColor?
    let peakColors: [CGColor]
    let wave1Colors: [CGColor]
    let wave2Colors: [CGColor]
    let rimLight: CGColor
    let lineGlow: CGColor?
}

let THEMES: [AttuneZenTheme] = [
    // 1. Default Flagship: 听涛星夜 (User's chosen minimalist single-line mountain-stream!)
    AttuneZenTheme(
        id: "attune_zen_ink",
        bgTop: hex(0x0A101B), bgBot: hex(0x162236),
        ambientGlow: hex(0x38BDF8, 0.22),
        moonColor: hex(0xE0F2FE, 0.20),
        sealColor: hex(0xF43F5E, 0.90),
        peakColors: [hex(0xFFFFFF, 0.98), hex(0xC7E8FF, 0.95)],
        wave1Colors: [hex(0x38BDF8, 0.94), hex(0x818CF8, 0.92)],
        wave2Colors: [hex(0x67E8F9, 0.68), hex(0x60A5FA, 0.56)],
        rimLight: rgba(1, 1, 1, 0.16),
        lineGlow: hex(0x38BDF8, 0.28)
    ),
    // 2. 宣纸墨线 (Warm Song-Dynasty Rice Paper + Sumi Ink Mountain Line + Vermilion Seal)
    AttuneZenTheme(
        id: "attune_zen_porcelain",
        bgTop: hex(0xFAF8F3), bgBot: hex(0xECE7DC),
        ambientGlow: hex(0x94A3B8, 0.12),
        moonColor: hex(0xCBD5E1, 0.42),
        sealColor: hex(0xC83E37, 0.92),
        peakColors: [hex(0x1E293B, 0.96), hex(0x334155, 0.92)],
        wave1Colors: [hex(0x0F766E, 0.92), hex(0x2563EB, 0.88)],
        wave2Colors: [hex(0x475569, 0.58), hex(0x0EA5E9, 0.52)],
        rimLight: rgba(0, 0, 0, 0.08),
        lineGlow: nil
    ),
    // 3. 天青青瓷 (Museum Ru-Ware Celadon + Pure Ivory Stroke + Deep Jade Stream)
    AttuneZenTheme(
        id: "attune_zen_celadon",
        bgTop: hex(0xC8DDD6), bgBot: hex(0x88AAA0),
        ambientGlow: hex(0xFFFFFF, 0.30),
        moonColor: hex(0xFFFFFF, 0.42),
        sealColor: hex(0xBC4741, 0.88),
        peakColors: [hex(0xFFFFFF, 0.98), hex(0xE8F4EF, 0.94)],
        wave1Colors: [hex(0x16423C, 0.92), hex(0x256960, 0.88)],
        wave2Colors: [hex(0xFFFFFF, 0.72), hex(0xD8EDE6, 0.60)],
        rimLight: rgba(1, 1, 1, 0.34),
        lineGlow: rgba(0.08, 0.24, 0.22, 0.14)
    ),
    // 4. 晴岚瓷蓝 (Apple Sky Porcelain + Deep Cobalt Mountain Stroke + Aqua Waves)
    AttuneZenTheme(
        id: "attune_zen_mist",
        bgTop: hex(0xF4F8FE), bgBot: hex(0xDAE8FA),
        ambientGlow: hex(0x60A5FA, 0.18),
        moonColor: hex(0x93C5FD, 0.32),
        sealColor: nil,
        peakColors: [hex(0x1E3A8A, 0.96), hex(0x3B82F6, 0.92)],
        wave1Colors: [hex(0x0284C7, 0.92), hex(0x4F46E5, 0.88)],
        wave2Colors: [hex(0x38BDF8, 0.64), hex(0x818CF8, 0.55)],
        rimLight: rgba(0.15, 0.28, 0.55, 0.10),
        lineGlow: nil
    ),
    // 5. 极光流弦 (Nordic Deep Indigo + Mint-Cyan-Violet Aurora Gradient Line)
    AttuneZenTheme(
        id: "attune_zen_aurora",
        bgTop: hex(0x081322), bgBot: hex(0x12263C),
        ambientGlow: hex(0x2DD4BF, 0.24),
        moonColor: hex(0xCCFBF1, 0.20),
        sealColor: nil,
        peakColors: [hex(0x5EEAD4, 0.98), hex(0x93C5FD, 0.96)],
        wave1Colors: [hex(0x34D399, 0.94), hex(0xA78BFA, 0.90)],
        wave2Colors: [hex(0x67E8F9, 0.65), hex(0xC4B5FD, 0.54)],
        rimLight: rgba(1, 1, 1, 0.16),
        lineGlow: hex(0x2DD4BF, 0.30)
    ),
    // 6. 暮山紫韵 (Velvet Dusk Violet + Silver-Lavender Stroke + Rose-Lilac Stream)
    AttuneZenTheme(
        id: "attune_zen_twilight",
        bgTop: hex(0x161229), bgBot: hex(0x2B2250),
        ambientGlow: hex(0xC084FC, 0.24),
        moonColor: hex(0xF5F3FF, 0.22),
        sealColor: hex(0xFB7185, 0.88),
        peakColors: [hex(0xFAF5FF, 0.98), hex(0xDDD6FE, 0.95)],
        wave1Colors: [hex(0xC084FC, 0.94), hex(0xF472B6, 0.90)],
        wave2Colors: [hex(0xA5B4FC, 0.66), hex(0xF9A8D4, 0.54)],
        rimLight: rgba(1, 1, 1, 0.16),
        lineGlow: hex(0xA855F7, 0.28)
    ),
    // 7. 松烟幽谷 (Deep Mountain Pine + Frosted Ivory Line + Emerald-Mint Waves)
    AttuneZenTheme(
        id: "attune_zen_pine",
        bgTop: hex(0x0B1B16), bgBot: hex(0x18342B),
        ambientGlow: hex(0x34D399, 0.22),
        moonColor: hex(0xECFDF5, 0.22),
        sealColor: hex(0xE11D48, 0.85),
        peakColors: [hex(0xF2FBF7, 0.98), hex(0xA7F3D0, 0.94)],
        wave1Colors: [hex(0x34D399, 0.94), hex(0x2DD4BF, 0.90)],
        wave2Colors: [hex(0x6EE7B7, 0.64), hex(0x5EEAD4, 0.54)],
        rimLight: rgba(1, 1, 1, 0.16),
        lineGlow: hex(0x34D399, 0.26)
    ),
    // 8. 晓雾暖晨 (Warm Apricot Morning Mist + Ink-Umber Line + Amber-Coral Waves)
    AttuneZenTheme(
        id: "attune_zen_dawn",
        bgTop: hex(0xFBF3EA), bgBot: hex(0xEED8C3),
        ambientGlow: hex(0xFB923C, 0.18),
        moonColor: hex(0xFB923C, 0.22),
        sealColor: hex(0xC2410C, 0.90),
        peakColors: [hex(0x3B2B28, 0.96), hex(0x6B4C43, 0.92)],
        wave1Colors: [hex(0xD97706, 0.92), hex(0xEA580C, 0.88)],
        wave2Colors: [hex(0xB45309, 0.58), hex(0xF59E0B, 0.52)],
        rimLight: rgba(0.25, 0.15, 0.10, 0.09),
        lineGlow: nil
    ),
    // 9. 纯粹黑白 (Dieter Rams Pure Architectural Graphite + Crisp White Single-Line)
    AttuneZenTheme(
        id: "attune_zen_mono",
        bgTop: hex(0x15161A), bgBot: hex(0x23252C),
        ambientGlow: hex(0xFFFFFF, 0.12),
        moonColor: hex(0xFFFFFF, 0.16),
        sealColor: nil,
        peakColors: [hex(0xFFFFFF, 0.98), hex(0xE4E4E7, 0.94)],
        wave1Colors: [hex(0xF4F4F5, 0.90), hex(0xA1A1AA, 0.86)],
        wave2Colors: [hex(0xD4D4D8, 0.56), hex(0x71717A, 0.48)],
        rimLight: rgba(1, 1, 1, 0.15),
        lineGlow: rgba(1, 1, 1, 0.16)
    ),
]

func squirclePath(in rect: CGRect, radius: CGFloat) -> CGPath {
    CGPath(roundedRect: rect, cornerWidth: radius, cornerHeight: radius, transform: nil)
}

func drawFlowingRibbon(ctx: CGContext, path: CGPath, lineWidth: CGFloat, colors: [CGColor], bounds: CGRect, glow: CGColor? = nil) {
    ctx.saveGState()
    if let g = glow {
        ctx.setShadow(offset: CGSize(width: 0, height: -4), blur: 18, color: g)
    }
    let stroked = path.copy(strokingWithWidth: lineWidth, lineCap: .round, lineJoin: .round, miterLimit: 4)
    ctx.addPath(stroked)
    ctx.clip()
    let grad = CGGradient(colorsSpace: cs, colors: colors as CFArray, locations: nil)!
    ctx.drawLinearGradient(grad, start: CGPoint(x: bounds.minX, y: bounds.midY), end: CGPoint(x: bounds.maxX, y: bounds.midY), options: [])
    ctx.restoreGState()
}

func renderIcon(theme: AttuneZenTheme, size: Int) -> CGImage {
    let s = CGFloat(size)
    let ctx = CGContext(
        data: nil, width: size, height: size,
        bitsPerComponent: 8, bytesPerRow: 0, space: cs,
        bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
    )!
    ctx.interpolationQuality = .high
    ctx.setAllowsAntialiasing(true)
    ctx.setShouldAntialias(true)

    let pad = s * 0.075
    let card = CGRect(x: pad, y: pad, width: s - pad * 2, height: s - pad * 2)
    let cornerR = card.width * 0.228
    let clipPath = squirclePath(in: card, radius: cornerR)

    ctx.saveGState()
    ctx.setShadow(offset: CGSize(width: 0, height: -s * 0.018), blur: s * 0.036, color: rgba(0, 0, 0, 0.30))
    ctx.addPath(clipPath)
    ctx.setFillColor(theme.bgBot)
    ctx.fillPath()
    ctx.restoreGState()

    ctx.saveGState()
    ctx.addPath(clipPath)
    ctx.clip()

    // 1. Silky vertical backdrop
    let bgGrad = CGGradient(colorsSpace: cs, colors: [theme.bgTop, theme.bgBot] as CFArray, locations: [0, 1])!
    ctx.drawLinearGradient(bgGrad, start: CGPoint(x: card.midX, y: card.maxY), end: CGPoint(x: card.midX, y: card.minY), options: [])

    // 2. Soft centered atmospheric glow
    let aura = CGGradient(colorsSpace: cs, colors: [theme.ambientGlow, rgba(0, 0, 0, 0)] as CFArray, locations: [0, 1])!
    ctx.drawRadialGradient(
        aura,
        startCenter: CGPoint(x: card.midX, y: card.minY + card.height * 0.46),
        startRadius: card.width * 0.04,
        endCenter: CGPoint(x: card.midX, y: card.minY + card.height * 0.46),
        endRadius: card.width * 0.56,
        options: []
    )

    // 3. Soft moon disc + optional delicate vermilion seal dot
    let moonR = card.width * 0.088
    let moonC = CGPoint(x: card.minX + card.width * 0.70, y: card.minY + card.height * 0.73)
    ctx.addEllipse(in: CGRect(x: moonC.x - moonR, y: moonC.y - moonR, width: moonR * 2, height: moonR * 2))
    ctx.setFillColor(theme.moonColor)
    ctx.fillPath()

    if let seal = theme.sealColor {
        let sr = card.width * 0.028
        let sc = CGPoint(x: card.minX + card.width * 0.76, y: card.minY + card.height * 0.76)
        let sRect = CGRect(x: sc.x - sr, y: sc.y - sr, width: sr * 2, height: sr * 2)
        ctx.addPath(CGPath(roundedRect: sRect, cornerWidth: sr * 0.46, cornerHeight: sr * 0.46, transform: nil))
        ctx.setFillColor(seal)
        ctx.fillPath()
    }

    let u = card.width / 1000.0
    let ox = card.minX
    let oy = card.minY

    // 4. Unified Continuous Single-Line Mountain Silhouette (高山)
    let peakStroke = CGMutablePath()
    peakStroke.move(to: CGPoint(x: ox + 148 * u, y: oy + 432 * u))
    peakStroke.addCurve(
        to: CGPoint(x: ox + 422 * u, y: oy + 762 * u),
        control1: CGPoint(x: ox + 266 * u, y: oy + 438 * u),
        control2: CGPoint(x: ox + 344 * u, y: oy + 762 * u)
    )
    peakStroke.addCurve(
        to: CGPoint(x: ox + 622 * u, y: oy + 542 * u),
        control1: CGPoint(x: ox + 496 * u, y: oy + 762 * u),
        control2: CGPoint(x: ox + 546 * u, y: oy + 542 * u)
    )
    peakStroke.addCurve(
        to: CGPoint(x: ox + 712 * u, y: oy + 638 * u),
        control1: CGPoint(x: ox + 664 * u, y: oy + 542 * u),
        control2: CGPoint(x: ox + 682 * u, y: oy + 638 * u)
    )
    peakStroke.addCurve(
        to: CGPoint(x: ox + 852 * u, y: oy + 432 * u),
        control1: CGPoint(x: ox + 754 * u, y: oy + 638 * u),
        control2: CGPoint(x: ox + 788 * u, y: oy + 438 * u)
    )
    drawFlowingRibbon(ctx: ctx, path: peakStroke, lineWidth: 40 * u, colors: theme.peakColors, bounds: card, glow: theme.lineGlow)

    // 5. Twin Flowing Water / Soundwave Ribbons (流水 · 知音共鸣)
    let stream1 = CGMutablePath()
    stream1.move(to: CGPoint(x: ox + 154 * u, y: oy + 322 * u))
    stream1.addCurve(
        to: CGPoint(x: ox + 500 * u, y: oy + 322 * u),
        control1: CGPoint(x: ox + 276 * u, y: oy + 408 * u),
        control2: CGPoint(x: ox + 382 * u, y: oy + 240 * u)
    )
    stream1.addCurve(
        to: CGPoint(x: ox + 846 * u, y: oy + 322 * u),
        control1: CGPoint(x: ox + 618 * u, y: oy + 404 * u),
        control2: CGPoint(x: ox + 732 * u, y: oy + 250 * u)
    )
    drawFlowingRibbon(ctx: ctx, path: stream1, lineWidth: 33 * u, colors: theme.wave1Colors, bounds: card, glow: theme.lineGlow)

    let stream2 = CGMutablePath()
    stream2.move(to: CGPoint(x: ox + 246 * u, y: oy + 212 * u))
    stream2.addCurve(
        to: CGPoint(x: ox + 754 * u, y: oy + 212 * u),
        control1: CGPoint(x: ox + 415 * u, y: oy + 282 * u),
        control2: CGPoint(x: ox + 585 * u, y: oy + 144 * u)
    )
    drawFlowingRibbon(ctx: ctx, path: stream2, lineWidth: 23 * u, colors: theme.wave2Colors, bounds: card)

    // 6. Refined Apple-style inner specular rim
    ctx.addPath(squirclePath(in: card.insetBy(dx: 1.5 * u, dy: 1.5 * u), radius: cornerR - 1.5 * u))
    ctx.setStrokeColor(theme.rimLight)
    ctx.setLineWidth(3.0 * u)
    ctx.strokePath()
    ctx.restoreGState()

    return ctx.makeImage()!
}

func savePNG(_ image: CGImage, to path: String) {
    let url = URL(fileURLWithPath: path) as CFURL
    let dest = CGImageDestinationCreateWithURL(url, "public.png" as CFString, 1, nil)!
    CGImageDestinationAddImage(dest, image, nil)
    CGImageDestinationFinalize(dest)
}

func resized(_ img: CGImage, to px: Int) -> CGImage {
    let ctx = CGContext(
        data: nil, width: px, height: px,
        bitsPerComponent: 8, bytesPerRow: 0, space: cs,
        bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
    )!
    ctx.interpolationQuality = .high
    ctx.draw(img, in: CGRect(x: 0, y: 0, width: px, height: px))
    return ctx.makeImage()!
}

let args = CommandLine.arguments
let repoRoot = args.count > 1 ? args[1] : FileManager.default.currentDirectoryPath
let macIconsDir = "\(repoRoot)/desktop/macos/icons"
let webIconsDir = "\(repoRoot)/attune/web/assets/icons"
let iconsetDir  = "\(repoRoot)/desktop/macos/Attune.iconset"
let mobIconPath = "\(repoRoot)/mobile/www/icon.png"

let fm = FileManager.default
try? fm.createDirectory(atPath: macIconsDir, withIntermediateDirectories: true)
try? fm.createDirectory(atPath: webIconsDir, withIntermediateDirectories: true)
try? fm.removeItem(atPath: iconsetDir)
try? fm.createDirectory(atPath: iconsetDir, withIntermediateDirectories: true)

for dir in [macIconsDir, webIconsDir] {
    if let files = try? fm.contentsOfDirectory(atPath: dir) {
        for f in files where f.hasSuffix(".png") {
            try? fm.removeItem(atPath: "\(dir)/\(f)")
        }
    }
}

for theme in THEMES {
    let img1024 = renderIcon(theme: theme, size: 1024)
    savePNG(img1024, to: "\(macIconsDir)/\(theme.id).png")
    savePNG(resized(img1024, to: 256), to: "\(webIconsDir)/\(theme.id).png")

    if theme.id == "attune_zen_ink" {
        savePNG(resized(img1024, to: 512), to: mobIconPath)
        let icnsSizes: [(String, Int)] = [
            ("icon_16x16.png", 16), ("icon_16x16@2x.png", 32),
            ("icon_32x32.png", 32), ("icon_32x32@2x.png", 64),
            ("icon_128x128.png", 128), ("icon_128x128@2x.png", 256),
            ("icon_256x256.png", 256), ("icon_256x256@2x.png", 512),
            ("icon_512x512.png", 512), ("icon_512x512@2x.png", 1024),
        ]
        for (fname, px) in icnsSizes {
            savePNG(resized(img1024, to: px), to: "\(iconsetDir)/\(fname)")
        }
    }
    print("Rendered \(theme.id)")
}
print("ALL 9 UNIFIED MINIMALIST LINE-ART ATTUNE ICONS GENERATED!")
