import Cocoa
import CoreGraphics
import Foundation

// ============================================================================
// Attune (知音) v3.2 — Apple Design Award Flagship Icon Studio
// "高山流水 · 知音律动" (Layered Mist Mountain Crest + Harmonic Soundwave Stream)
// - macOS Dock & AppIcon.icns: Apple HIG 824/1024 Squircle with Volumetric Rim
// - In-App Brand / Web / Mobile / Windows: Full-Bleed Zero-Border Canvas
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

struct AttuneMasterTheme {
    let id: String
    let bgTop: CGColor
    let bgMid: CGColor
    let bgBot: CGColor
    let auraColor: CGColor
    let moonGlow: CGColor
    let moonCore: CGColor
    let mountainFillTop: CGColor
    let mountainFillBot: CGColor
    let ridgeLeft: CGColor
    let ridgeRight: CGColor
    let wave1Left: CGColor
    let wave1Right: CGColor
    let wave2Left: CGColor
    let wave2Right: CGColor
    let wave3Color: CGColor
    let rimLight: CGColor
    let strokeGlow: CGColor?
}

let THEMES: [AttuneMasterTheme] = [
    // 1. Default Flagship: 听涛星夜 (Deep Midnight Sapphire + Luminous Ice Ridge + Cyan-Indigo Acoustic Stream)
    AttuneMasterTheme(
        id: "attune_zen_ink",
        bgTop: hex(0x0B1528), bgMid: hex(0x0F1F3A), bgBot: hex(0x080E1C),
        auraColor: hex(0x38BDF8, 0.28),
        moonGlow: hex(0x7DD3FC, 0.26), moonCore: hex(0xF0F9FF, 0.88),
        mountainFillTop: hex(0x38BDF8, 0.24), mountainFillBot: hex(0x0F172A, 0.02),
        ridgeLeft: hex(0xFFFFFF, 0.99), ridgeRight: hex(0xBAE6FD, 0.96),
        wave1Left: hex(0x38BDF8, 0.98), wave1Right: hex(0x818CF8, 0.96),
        wave2Left: hex(0x67E8F9, 0.82), wave2Right: hex(0xA78BFA, 0.78),
        wave3Color: hex(0x7DD3FC, 0.46),
        rimLight: rgba(1, 1, 1, 0.22),
        strokeGlow: hex(0x38BDF8, 0.34)
    ),
    // 2. 宣纸墨线 (Warm Song-Dynasty Porcelain + Sumi Ink Wash Mountain + Jade-Cobalt Stream)
    AttuneMasterTheme(
        id: "attune_zen_porcelain",
        bgTop: hex(0xFCFBF7), bgMid: hex(0xF4EFE6), bgBot: hex(0xE8E1D3),
        auraColor: hex(0x0F766E, 0.10),
        moonGlow: hex(0xF59E0B, 0.18), moonCore: hex(0xD97706, 0.45),
        mountainFillTop: hex(0x334155, 0.16), mountainFillBot: hex(0x334155, 0.01),
        ridgeLeft: hex(0x0F172A, 0.96), ridgeRight: hex(0x334155, 0.92),
        wave1Left: hex(0x0F766E, 0.94), wave1Right: hex(0x1D4ED8, 0.90),
        wave2Left: hex(0x14B8A6, 0.72), wave2Right: hex(0x3B82F6, 0.66),
        wave3Color: hex(0x475569, 0.38),
        rimLight: rgba(1, 1, 1, 0.65),
        strokeGlow: nil
    ),
    // 3. 天青青瓷 (Museum Ru-Ware Celadon Glaze + White Jade Crest + Deep Pine-Teal Stream)
    AttuneMasterTheme(
        id: "attune_zen_celadon",
        bgTop: hex(0xCFE4DD), bgMid: hex(0xA6C6BC), bgBot: hex(0x7DA398),
        auraColor: hex(0xFFFFFF, 0.34),
        moonGlow: hex(0xFFFFFF, 0.30), moonCore: hex(0xFFFFFF, 0.86),
        mountainFillTop: hex(0xFFFFFF, 0.28), mountainFillBot: hex(0x134E4A, 0.03),
        ridgeLeft: hex(0xFFFFFF, 0.99), ridgeRight: hex(0xECFDF5, 0.95),
        wave1Left: hex(0x11423B, 0.94), wave1Right: hex(0x1F6359, 0.90),
        wave2Left: hex(0xFFFFFF, 0.82), wave2Right: hex(0xE6F4F0, 0.72),
        wave3Color: hex(0x134E4A, 0.44),
        rimLight: rgba(1, 1, 1, 0.42),
        strokeGlow: rgba(0.06, 0.22, 0.20, 0.14)
    ),
    // 4. 晴岚瓷蓝 (macOS Tahoe Frosted Sky + Cobalt Mountain + Azure Acoustic Wave)
    AttuneMasterTheme(
        id: "attune_zen_mist",
        bgTop: hex(0xF6FAFF), bgMid: hex(0xE3EEFD), bgBot: hex(0xCCE0FA),
        auraColor: hex(0x3B82F6, 0.18),
        moonGlow: hex(0x60A5FA, 0.22), moonCore: hex(0x3B82F6, 0.42),
        mountainFillTop: hex(0x2563EB, 0.18), mountainFillBot: hex(0x2563EB, 0.01),
        ridgeLeft: hex(0x1E3A8A, 0.96), ridgeRight: hex(0x2563EB, 0.92),
        wave1Left: hex(0x0284C7, 0.95), wave1Right: hex(0x4F46E5, 0.92),
        wave2Left: hex(0x38BDF8, 0.76), wave2Right: hex(0x818CF8, 0.70),
        wave3Color: hex(0x3B82F6, 0.40),
        rimLight: rgba(1, 1, 1, 0.72),
        strokeGlow: nil
    ),
    // 5. 极光流弦 (Nordic Deep Cosmos + Emerald-Aqua-Violet Aurora Ribbons)
    AttuneMasterTheme(
        id: "attune_zen_aurora",
        bgTop: hex(0x071521), bgMid: hex(0x0D2638), bgBot: hex(0x07101C),
        auraColor: hex(0x2DD4BF, 0.28),
        moonGlow: hex(0x5EEAD4, 0.26), moonCore: hex(0xCCFBF1, 0.88),
        mountainFillTop: hex(0x2DD4BF, 0.24), mountainFillBot: hex(0x0D9488, 0.02),
        ridgeLeft: hex(0x99F6E4, 0.99), ridgeRight: hex(0x93C5FD, 0.96),
        wave1Left: hex(0x34D399, 0.97), wave1Right: hex(0xA78BFA, 0.95),
        wave2Left: hex(0x5EEAD4, 0.78), wave2Right: hex(0xC4B5FD, 0.72),
        wave3Color: hex(0x2DD4BF, 0.45),
        rimLight: rgba(1, 1, 1, 0.22),
        strokeGlow: hex(0x2DD4BF, 0.34)
    ),
    // 6. 暮山紫韵 (Velvet Dusk Indigo + Pearl Crest + Orchid-Rose Harmonic Stream)
    AttuneMasterTheme(
        id: "attune_zen_twilight",
        bgTop: hex(0x16112B), bgMid: hex(0x271D4B), bgBot: hex(0x110D22),
        auraColor: hex(0xC084FC, 0.28),
        moonGlow: hex(0xF472B6, 0.26), moonCore: hex(0xFCE7F3, 0.88),
        mountainFillTop: hex(0xC084FC, 0.24), mountainFillBot: hex(0x4C1D95, 0.02),
        ridgeLeft: hex(0xFFFFFF, 0.99), ridgeRight: hex(0xE9D5FF, 0.95),
        wave1Left: hex(0xC084FC, 0.97), wave1Right: hex(0xFB7185, 0.95),
        wave2Left: hex(0xA5B4FC, 0.78), wave2Right: hex(0xF9A8D4, 0.72),
        wave3Color: hex(0xD8B4FE, 0.44),
        rimLight: rgba(1, 1, 1, 0.22),
        strokeGlow: hex(0xC084FC, 0.32)
    ),
    // 7. 松烟幽谷 (Deep Emerald Forest + Ivory Mist Crest + Jade Spring Waves)
    AttuneMasterTheme(
        id: "attune_zen_pine",
        bgTop: hex(0x091A15), bgMid: hex(0x133027), bgBot: hex(0x07130F),
        auraColor: hex(0x34D399, 0.25),
        moonGlow: hex(0x6EE7B7, 0.24), moonCore: hex(0xECFDF5, 0.88),
        mountainFillTop: hex(0x34D399, 0.22), mountainFillBot: hex(0x064E3B, 0.02),
        ridgeLeft: hex(0xF0FDF4, 0.99), ridgeRight: hex(0xA7F3D0, 0.95),
        wave1Left: hex(0x34D399, 0.97), wave1Right: hex(0x2DD4BF, 0.94),
        wave2Left: hex(0x6EE7B7, 0.78), wave2Right: hex(0x5EEAD4, 0.70),
        wave3Color: hex(0x34D399, 0.44),
        rimLight: rgba(1, 1, 1, 0.20),
        strokeGlow: hex(0x34D399, 0.30)
    ),
    // 8. 晓雾暖晨 (Warm Dawn Silk + Espresso Ridge + Golden-Amber Acoustic Waves)
    AttuneMasterTheme(
        id: "attune_zen_dawn",
        bgTop: hex(0xFDF6EE), bgMid: hex(0xF5E5D2), bgBot: hex(0xEAD2B7),
        auraColor: hex(0xF59E0B, 0.20),
        moonGlow: hex(0xFB923C, 0.25), moonCore: hex(0xEA580C, 0.54),
        mountainFillTop: hex(0x78350F, 0.15), mountainFillBot: hex(0x78350F, 0.01),
        ridgeLeft: hex(0x291D18, 0.96), ridgeRight: hex(0x5C3D2E, 0.92),
        wave1Left: hex(0xD97706, 0.95), wave1Right: hex(0xEA580C, 0.92),
        wave2Left: hex(0xF59E0B, 0.76), wave2Right: hex(0xFB7185, 0.68),
        wave3Color: hex(0xB45309, 0.40),
        rimLight: rgba(1, 1, 1, 0.66),
        strokeGlow: nil
    ),
    // 9. 纯粹黑白 (Braun / Bauhaus Obsidian Graphite + Pure Titanium Line)
    AttuneMasterTheme(
        id: "attune_zen_mono",
        bgTop: hex(0x1B1C22), bgMid: hex(0x14151A), bgBot: hex(0x0D0E12),
        auraColor: hex(0xFFFFFF, 0.14),
        moonGlow: hex(0xFFFFFF, 0.16), moonCore: hex(0xFFFFFF, 0.76),
        mountainFillTop: hex(0xFFFFFF, 0.15), mountainFillBot: hex(0xFFFFFF, 0.01),
        ridgeLeft: hex(0xFFFFFF, 0.99), ridgeRight: hex(0xE4E4E7, 0.95),
        wave1Left: hex(0xFFFFFF, 0.94), wave1Right: hex(0xA1A1AA, 0.90),
        wave2Left: hex(0xD4D4D8, 0.70), wave2Right: hex(0x71717A, 0.62),
        wave3Color: hex(0xA1A1AA, 0.38),
        rimLight: rgba(1, 1, 1, 0.20),
        strokeGlow: rgba(1, 1, 1, 0.18)
    ),
]

func squirclePath(in rect: CGRect, radius: CGFloat) -> CGPath {
    CGPath(roundedRect: rect, cornerWidth: radius, cornerHeight: radius, transform: nil)
}

/// Builds a tapered variable-width ribbon polygon along sampled points (feathered ends, sculptural center!)
func drawTaperedRibbon(
    ctx: CGContext,
    points: [CGPoint],
    maxHalfWidth: CGFloat,
    leftColor: CGColor,
    rightColor: CGColor,
    bounds: CGRect,
    glow: CGColor? = nil
) {
    guard points.count >= 4 else { return }
    var upper: [CGPoint] = []
    var lower: [CGPoint] = []
    let n = points.count
    for i in 0..<n {
        let t = CGFloat(i) / CGFloat(n - 1)
        // Smooth raised-sine taper: 0 at tips -> full sculptural thickness across middle
        let env = pow(sin(CGFloat.pi * t), 0.62)
        let hw = max(0.5, maxHalfWidth * env)
        let pPrev = points[max(0, i - 1)]
        let pNext = points[min(n - 1, i + 1)]
        let dx = pNext.x - pPrev.x
        let dy = pNext.y - pPrev.y
        let len = max(0.0001, hypot(dx, dy))
        let nx = -dy / len
        let ny = dx / len
        upper.append(CGPoint(x: points[i].x + nx * hw, y: points[i].y + ny * hw))
        lower.append(CGPoint(x: points[i].x - nx * hw, y: points[i].y - ny * hw))
    }

    let poly = CGMutablePath()
    poly.move(to: upper[0])
    for i in 1..<n { poly.addLine(to: upper[i]) }
    for i in (0..<n).reversed() { poly.addLine(to: lower[i]) }
    poly.closeSubpath()

    ctx.saveGState()
    if let g = glow {
        ctx.setShadow(offset: CGSize(width: 0, height: -maxHalfWidth * 0.15), blur: maxHalfWidth * 1.15, color: g)
    }
    ctx.addPath(poly)
    ctx.clip()
    let grad = CGGradient(colorsSpace: cs, colors: [leftColor, rightColor] as CFArray, locations: [0, 1])!
    ctx.drawLinearGradient(
        grad,
        start: CGPoint(x: points.first!.x, y: bounds.midY),
        end: CGPoint(x: points.last!.x, y: bounds.midY),
        options: [.drawsBeforeStartLocation, .drawsAfterEndLocation]
    )
    ctx.restoreGState()
}

func cubicPoint(_ t: CGFloat, _ p0: CGPoint, _ p1: CGPoint, _ p2: CGPoint, _ p3: CGPoint) -> CGPoint {
    let mt = 1.0 - t
    let a = mt * mt * mt
    let b = 3.0 * mt * mt * t
    let c = 3.0 * mt * t * t
    let d = t * t * t
    return CGPoint(
        x: a * p0.x + b * p1.x + c * p2.x + d * p3.x,
        y: a * p0.y + b * p1.y + c * p2.y + d * p3.y
    )
}

func sampleSegments(_ segs: [(CGPoint, CGPoint, CGPoint, CGPoint)], stepsPerSeg: Int = 48) -> [CGPoint] {
    var pts: [CGPoint] = []
    for (sIdx, seg) in segs.enumerated() {
        let startStep = (sIdx == 0) ? 0 : 1
        for i in startStep...stepsPerSeg {
            let t = CGFloat(i) / CGFloat(stepsPerSeg)
            pts.append(cubicPoint(t, seg.0, seg.1, seg.2, seg.3))
        }
    }
    return pts
}

func renderIcon(theme: AttuneMasterTheme, size: Int, fullBleed: Bool) -> CGImage {
    let s = CGFloat(size)
    let ctx = CGContext(
        data: nil, width: size, height: size,
        bitsPerComponent: 8, bytesPerRow: 0, space: cs,
        bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
    )!
    ctx.interpolationQuality = .high
    ctx.setAllowsAntialiasing(true)
    ctx.setShouldAntialias(true)

    let pad: CGFloat = fullBleed ? 0.0 : (s * 0.088)
    let card = CGRect(x: pad, y: pad, width: s - pad * 2, height: s - pad * 2)
    let cornerR: CGFloat = fullBleed ? 0.0 : (card.width * 0.226)
    let clipPath = fullBleed ? CGPath(rect: card, transform: nil) : squirclePath(in: card, radius: cornerR)

    if !fullBleed {
        ctx.saveGState()
        ctx.setShadow(offset: CGSize(width: 0, height: -s * 0.016), blur: s * 0.034, color: rgba(0, 0, 0, 0.34))
        ctx.addPath(clipPath)
        ctx.setFillColor(theme.bgBot)
        ctx.fillPath()
        ctx.restoreGState()
    }

    ctx.saveGState()
    ctx.addPath(clipPath)
    ctx.clip()

    // 1. Rich 3-stop atmospheric backdrop
    let bgGrad = CGGradient(colorsSpace: cs, colors: [theme.bgTop, theme.bgMid, theme.bgBot] as CFArray, locations: [0.0, 0.52, 1.0])!
    ctx.drawLinearGradient(bgGrad, start: CGPoint(x: card.midX, y: card.maxY), end: CGPoint(x: card.midX, y: card.minY), options: [])

    // 2. Seamless center ambient glow (with .drawsBeforeStartLocation so ZERO dark center pinhole!)
    let aura = CGGradient(colorsSpace: cs, colors: [theme.auraColor, rgba(0, 0, 0, 0)] as CFArray, locations: [0.0, 1.0])!
    ctx.drawRadialGradient(
        aura,
        startCenter: CGPoint(x: card.midX, y: card.minY + card.height * 0.50),
        startRadius: 0,
        endCenter: CGPoint(x: card.midX, y: card.minY + card.height * 0.50),
        endRadius: card.width * 0.58,
        options: [.drawsBeforeStartLocation]
    )

    let u = card.width / 1000.0
    let ox = card.minX
    let oy = card.minY
    func pt(_ x: CGFloat, _ y: CGFloat) -> CGPoint { CGPoint(x: ox + x * u, y: oy + y * u) }

    // 3. Poetic luminous full moon behind distant secondary peak (pure, serene — no clutter dot!)
    let moonCenter = pt(708, 728)
    let moonHalo = CGGradient(colorsSpace: cs, colors: [theme.moonGlow, rgba(0, 0, 0, 0)] as CFArray, locations: [0.0, 1.0])!
    ctx.drawRadialGradient(
        moonHalo,
        startCenter: moonCenter, startRadius: 0,
        endCenter: moonCenter, endRadius: 155 * u,
        options: [.drawsBeforeStartLocation]
    )
    let moonR = 54 * u
    ctx.addEllipse(in: CGRect(x: moonCenter.x - moonR, y: moonCenter.y - moonR, width: moonR * 2, height: moonR * 2))
    ctx.setFillColor(theme.moonCore)
    ctx.fillPath()

    // 4. Sculptural Twin-Peak Mountain Crest (高山: Main Peak + Distant Echo Peak)
    let mountainSegs: [(CGPoint, CGPoint, CGPoint, CGPoint)] = [
        (pt(112, 462), pt(228, 468), pt(322, 774), pt(418, 774)),
        (pt(418, 774), pt(504, 774), pt(548, 566), pt(616, 566)),
        (pt(616, 566), pt(662, 566), pt(686, 658), pt(730, 658)),
        (pt(730, 658), pt(778, 658), pt(816, 472), pt(888, 462)),
    ]
    let ridgePts = sampleSegments(mountainSegs, stepsPerSeg: 56)

    // Soft glass mist fill beneath the mountain ridge (creates luxury depth!)
    ctx.saveGState()
    let mFill = CGMutablePath()
    mFill.move(to: ridgePts.first!)
    for p in ridgePts.dropFirst() { mFill.addLine(to: p) }
    mFill.addLine(to: pt(888, 395))
    mFill.addLine(to: pt(112, 395))
    mFill.closeSubpath()
    ctx.addPath(mFill)
    ctx.clip()
    let mfGrad = CGGradient(colorsSpace: cs, colors: [theme.mountainFillTop, theme.mountainFillBot] as CFArray, locations: [0.0, 1.0])!
    ctx.drawLinearGradient(mfGrad, start: pt(500, 774), end: pt(500, 395), options: [])
    ctx.restoreGState()

    // Crisp tapered mountain ridge ribbon
    drawTaperedRibbon(
        ctx: ctx, points: ridgePts, maxHalfWidth: 21 * u,
        leftColor: theme.ridgeLeft, rightColor: theme.ridgeRight,
        bounds: card, glow: theme.strokeGlow
    )

    // 5. Three Harmonic Soundwave-Water Ribbons (流水 · 知音声波律动)
    // Wave 1: Primary resonant acoustic wave
    var wave1Pts: [CGPoint] = []
    let steps = 180
    for i in 0...steps {
        let t = CGFloat(i) / CGFloat(steps)
        let x = 118.0 + 764.0 * t
        let env = pow(sin(CGFloat.pi * t), 0.85)
        let y = 348.0 + 54.0 * env * sin(2.0 * CGFloat.pi * (t * 1.65 - 0.12))
        wave1Pts.append(pt(x, y))
    }
    drawTaperedRibbon(
        ctx: ctx, points: wave1Pts, maxHalfWidth: 18.5 * u,
        leftColor: theme.wave1Left, rightColor: theme.wave1Right,
        bounds: card, glow: theme.strokeGlow
    )

    // Wave 2: Counter-phase silk harmonic overtone
    var wave2Pts: [CGPoint] = []
    for i in 0...steps {
        let t = CGFloat(i) / CGFloat(steps)
        let x = 172.0 + 656.0 * t
        let env = pow(sin(CGFloat.pi * t), 0.90)
        let y = 252.0 + 40.0 * env * sin(2.0 * CGFloat.pi * (t * 1.55 + 0.36))
        wave2Pts.append(pt(x, y))
    }
    drawTaperedRibbon(
        ctx: ctx, points: wave2Pts, maxHalfWidth: 13.5 * u,
        leftColor: theme.wave2Left, rightColor: theme.wave2Right,
        bounds: card
    )

    // Wave 3: Subtle deep-water bass reflection
    var wave3Pts: [CGPoint] = []
    for i in 0...steps {
        let t = CGFloat(i) / CGFloat(steps)
        let x = 268.0 + 464.0 * t
        let env = pow(sin(CGFloat.pi * t), 0.95)
        let y = 172.0 + 22.0 * env * sin(2.0 * CGFloat.pi * (t * 1.25 - 0.08))
        wave3Pts.append(pt(x, y))
    }
    drawTaperedRibbon(
        ctx: ctx, points: wave3Pts, maxHalfWidth: 8.5 * u,
        leftColor: theme.wave3Color, rightColor: theme.wave3Color,
        bounds: card
    )

    // 6. Subtle Apple Liquid Glass specular inner rim on macOS squircle
    if !fullBleed {
        ctx.addPath(squirclePath(in: card.insetBy(dx: 1.5 * u, dy: 1.5 * u), radius: cornerR - 1.5 * u))
        ctx.setStrokeColor(theme.rimLight)
        ctx.setLineWidth(2.8 * u)
        ctx.strokePath()
    }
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

for theme in THEMES {
    // Supersample at 2048 -> downsample to 1024 / 512 / 256 for razor-sharp Retina curves!
    let macHi = renderIcon(theme: theme, size: 2048, fullBleed: false)
    let mac1024 = resized(macHi, to: 1024)
    savePNG(mac1024, to: "\(macIconsDir)/\(theme.id).png")

    let fullHi = renderIcon(theme: theme, size: 1024, fullBleed: true)
    savePNG(resized(fullHi, to: 256), to: "\(webIconsDir)/\(theme.id).png")

    if theme.id == "attune_zen_ink" {
        savePNG(resized(fullHi, to: 512), to: mobIconPath)
        let icnsSizes: [(String, Int)] = [
            ("icon_16x16.png", 16), ("icon_16x16@2x.png", 32),
            ("icon_32x32.png", 32), ("icon_32x32@2x.png", 64),
            ("icon_128x128.png", 128), ("icon_128x128@2x.png", 256),
            ("icon_256x256.png", 256), ("icon_256x256@2x.png", 512),
            ("icon_512x512.png", 512), ("icon_512x512@2x.png", 1024),
        ]
        for (fname, px) in icnsSizes {
            savePNG(resized(mac1024, to: px), to: "\(iconsetDir)/\(fname)")
        }
    }
    print("Rendered \(theme.id)")
}
print("ALL 9 FLAGSHIP SUPERSAMPLED ATTUNE ICONS GENERATED!")
