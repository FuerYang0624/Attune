import Cocoa
import CoreGraphics

// ============================================================================
// Attune (知音) — Minimalist "高山流水 · High Mountains & Flowing Stream"
// Apple-HIG Supersampled Vector Icon Studio (9 Refined Minimalist Editions)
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

enum IconStyle {
    case classicLandscape   // Layered twin minimalist peaks + 3 flowing acoustic stream ribbons
    case zenSingleLine      // Ultra-minimal continuous calligraphic mountain-to-soundwave stroke
}

struct AttuneIconTheme {
    let id: String
    let bgTop: CGColor
    let bgBot: CGColor
    let ambientGlow: CGColor
    let moonColor: CGColor
    let sealColor: CGColor?      // Optional subtle vermilion seal dot for ink/porcelain aesthetics
    let backPeakTop: CGColor
    let backPeakBot: CGColor
    let frontPeakTop: CGColor
    let frontPeakBot: CGColor
    let wave1: [CGColor]
    let wave2: [CGColor]
    let wave3: [CGColor]
    let rimLight: CGColor
    let style: IconStyle
}

let THEMES: [AttuneIconTheme] = [
    // 1. Default Flagship: 水墨青岚 (Deep Ink-Slate + Porcelain Peaks + Celadon-Cyan Flowing Stream)
    AttuneIconTheme(
        id: "attune_ink",
        bgTop: hex(0x0D1622), bgBot: hex(0x182A3D),
        ambientGlow: hex(0x5EEAD4, 0.22),
        moonColor: hex(0xE8F8F5, 0.22),
        sealColor: nil,
        backPeakTop: hex(0x649BB5, 0.62), backPeakBot: hex(0x2B4964, 0.35),
        frontPeakTop: hex(0xF6FAF9, 0.98), frontPeakBot: hex(0xCBE2E8, 0.88),
        wave1: [hex(0x67E8F9), hex(0x5EEAD4)],
        wave2: [hex(0x93C5FD, 0.90), hex(0x6EE7B7, 0.85)],
        wave3: [hex(0xE0F2FE, 0.56), hex(0x99F6E4, 0.48)],
        rimLight: rgba(1, 1, 1, 0.16),
        style: .classicLandscape
    ),
    // 2. 宣纸素白 (Song Dynasty Warm Xuan Paper + Sumi Ink Mountains + Tiny Vermilion Seal)
    AttuneIconTheme(
        id: "attune_porcelain",
        bgTop: hex(0xFAF8F3), bgBot: hex(0xECE8DE),
        ambientGlow: hex(0x94A3B8, 0.14),
        moonColor: hex(0xCBD5E1, 0.35),
        sealColor: hex(0xC83E37, 0.92),
        backPeakTop: hex(0x94A3B8, 0.56), backPeakBot: hex(0xCBD5E1, 0.26),
        frontPeakTop: hex(0x1E293B, 0.96), frontPeakBot: hex(0x334155, 0.88),
        wave1: [hex(0x0F766E), hex(0x1D4ED8)],
        wave2: [hex(0x334155, 0.82), hex(0x0D9488, 0.78)],
        wave3: [hex(0x64748B, 0.48), hex(0x38BDF8, 0.45)],
        rimLight: rgba(0, 0, 0, 0.08),
        style: .classicLandscape
    ),
    // 3. 天青汝窑 (Museum Ru-Ware Celadon + Ivory Peak + Deep Jade Water)
    AttuneIconTheme(
        id: "attune_celadon",
        bgTop: hex(0xC6DBD4), bgBot: hex(0x88AAA1),
        ambientGlow: hex(0xFFFFFF, 0.32),
        moonColor: hex(0xFFFFFF, 0.42),
        sealColor: hex(0xB8473F, 0.85),
        backPeakTop: hex(0x53756D, 0.58), backPeakBot: hex(0x39564F, 0.30),
        frontPeakTop: hex(0xFAFBF9, 0.98), frontPeakBot: hex(0xDCEAE4, 0.88),
        wave1: [hex(0x1B433E), hex(0x2B6A62)],
        wave2: [hex(0x2D5E57, 0.80), hex(0x163834, 0.78)],
        wave3: [hex(0xFFFFFF, 0.64), hex(0xE2F2EC, 0.52)],
        rimLight: rgba(1, 1, 1, 0.35),
        style: .classicLandscape
    ),
    // 4. 晴岚雾蓝 (Crisp macOS Mist Porcelain + Indigo Peaks + Glassy Azure Waves)
    AttuneIconTheme(
        id: "attune_mist_blue",
        bgTop: hex(0xF3F7FD), bgBot: hex(0xDBE8FA),
        ambientGlow: hex(0x60A5FA, 0.20),
        moonColor: hex(0x93C5FD, 0.30),
        sealColor: nil,
        backPeakTop: hex(0x93C5FD, 0.65), backPeakBot: hex(0xBFDBFE, 0.30),
        frontPeakTop: hex(0x2A3C74, 0.96), frontPeakBot: hex(0x4361AE, 0.88),
        wave1: [hex(0x2563EB), hex(0x06B6D4)],
        wave2: [hex(0x4F46E5, 0.84), hex(0x38BDF8, 0.82)],
        wave3: [hex(0x60A5FA, 0.50), hex(0x818CF8, 0.45)],
        rimLight: rgba(0.15, 0.25, 0.50, 0.10),
        style: .classicLandscape
    ),
    // 5. 暮山紫岚 (Twilight Dusk Indigo-Violet + Silver Peaks + Lavender Stream)
    AttuneIconTheme(
        id: "attune_twilight",
        bgTop: hex(0x17142B), bgBot: hex(0x2C2452),
        ambientGlow: hex(0xA78BFA, 0.24),
        moonColor: hex(0xF3E8FF, 0.25),
        sealColor: nil,
        backPeakTop: hex(0x7C6EC4, 0.58), backPeakBot: hex(0x3D3273, 0.30),
        frontPeakTop: hex(0xF5F3FF, 0.98), frontPeakBot: hex(0xDDD6FE, 0.86),
        wave1: [hex(0xC4B5FD), hex(0xF0ABFC)],
        wave2: [hex(0x818CF8, 0.88), hex(0x93C5FD, 0.84)],
        wave3: [hex(0xEDE9FE, 0.50), hex(0xC084FC, 0.44)],
        rimLight: rgba(1, 1, 1, 0.16),
        style: .classicLandscape
    ),
    // 6. 松烟黛绿 (Deep Mountain Pine + Frosted Mist Peaks + Pale Mint Stream)
    AttuneIconTheme(
        id: "attune_pine",
        bgTop: hex(0x0D1E18), bgBot: hex(0x1A382E),
        ambientGlow: hex(0x34D399, 0.20),
        moonColor: hex(0xECFDF5, 0.24),
        sealColor: nil,
        backPeakTop: hex(0x4B836E, 0.58), backPeakBot: hex(0x21473A, 0.30),
        frontPeakTop: hex(0xF2FBF7, 0.98), frontPeakBot: hex(0xC6EBD9, 0.86),
        wave1: [hex(0x6EE7B7), hex(0x5EEAD4)],
        wave2: [hex(0xA7F3D0, 0.86), hex(0x34D399, 0.80)],
        wave3: [hex(0xECFDF5, 0.48), hex(0x6EE7B7, 0.42)],
        rimLight: rgba(1, 1, 1, 0.16),
        style: .classicLandscape
    ),
    // 7. 晓雾晨曦 (Warm Morning Mist Apricot + Charcoal-Umber Ridge + Amber-Slate Waves)
    AttuneIconTheme(
        id: "attune_dawn",
        bgTop: hex(0xFBF3EA), bgBot: hex(0xEED8C4),
        ambientGlow: hex(0xFB923C, 0.18),
        moonColor: hex(0xF97316, 0.22),
        sealColor: hex(0xC2410C, 0.88),
        backPeakTop: hex(0xB8937A, 0.56), backPeakBot: hex(0xD8BCAA, 0.28),
        frontPeakTop: hex(0x3B2F2F, 0.95), frontPeakBot: hex(0x59443F, 0.86),
        wave1: [hex(0xD97706), hex(0xEA580C)],
        wave2: [hex(0x475569, 0.82), hex(0xB45309, 0.78)],
        wave3: [hex(0x92400E, 0.46), hex(0xF59E0B, 0.44)],
        rimLight: rgba(0.25, 0.15, 0.10, 0.09),
        style: .classicLandscape
    ),
    // 8. 极简墨白 (Architectural Pure Graphite + Crisp White Peaks & Silver Waves)
    AttuneIconTheme(
        id: "attune_monochrome",
        bgTop: hex(0x16171B), bgBot: hex(0x24262C),
        ambientGlow: hex(0xFFFFFF, 0.12),
        moonColor: hex(0xFFFFFF, 0.18),
        sealColor: nil,
        backPeakTop: hex(0x71717A, 0.55), backPeakBot: hex(0x3F3F46, 0.25),
        frontPeakTop: hex(0xFAFAFA, 0.98), frontPeakBot: hex(0xD4D4D8, 0.88),
        wave1: [hex(0xFFFFFF), hex(0xD4D4D8)],
        wave2: [hex(0xE4E4E7, 0.80), hex(0xA1A1AA, 0.75)],
        wave3: [hex(0xD4D4D8, 0.46), hex(0x71717A, 0.42)],
        rimLight: rgba(1, 1, 1, 0.15),
        style: .classicLandscape
    ),
    // 9. 听涛细弦 (Ultra-Minimal Continuous Single-Line Mountain-to-Acoustic-Wave)
    AttuneIconTheme(
        id: "attune_zen_line",
        bgTop: hex(0x0B0F18), bgBot: hex(0x162033),
        ambientGlow: hex(0x38BDF8, 0.22),
        moonColor: hex(0xE0F2FE, 0.20),
        sealColor: hex(0xF43F5E, 0.88),
        backPeakTop: hex(0x38BDF8, 0.50), backPeakBot: hex(0x818CF8, 0.20),
        frontPeakTop: hex(0xFFFFFF, 0.98), frontPeakBot: hex(0xBAE6FD, 0.92),
        wave1: [hex(0xFFFFFF), hex(0x7DD3FC)],
        wave2: [hex(0x38BDF8, 0.88), hex(0x818CF8, 0.85)],
        wave3: [hex(0x99F6E4, 0.60), hex(0x60A5FA, 0.50)],
        rimLight: rgba(1, 1, 1, 0.16),
        style: .zenSingleLine
    ),
]

func squirclePath(in rect: CGRect, radius: CGFloat) -> CGPath {
    CGPath(roundedRect: rect, cornerWidth: radius, cornerHeight: radius, transform: nil)
}

/// Draws a smooth gradient-stroked flowing water / soundwave ribbon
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

func renderIcon(theme: AttuneIconTheme, size: Int) -> CGImage {
    let s = CGFloat(size)
    let ctx = CGContext(
        data: nil, width: size, height: size,
        bitsPerComponent: 8, bytesPerRow: 0, space: cs,
        bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
    )!
    ctx.interpolationQuality = .high
    ctx.setAllowsAntialiasing(true)
    ctx.setShouldAntialias(true)

    // macOS standard icon inset (~8.5% margin inside 1024px canvas, squircle corner ~22.5%)
    let pad = s * 0.075
    let card = CGRect(x: pad, y: pad, width: s - pad * 2, height: s - pad * 2)
    let cornerR = card.width * 0.228
    let clipPath = squirclePath(in: card, radius: cornerR)

    // Subtle outer elevation shadow
    ctx.saveGState()
    ctx.setShadow(offset: CGSize(width: 0, height: -s * 0.018), blur: s * 0.036, color: rgba(0, 0, 0, 0.32))
    ctx.addPath(clipPath)
    ctx.setFillColor(theme.bgBot)
    ctx.fillPath()
    ctx.restoreGState()

    // Clip everything cleanly inside the macOS squircle
    ctx.saveGState()
    ctx.addPath(clipPath)
    ctx.clip()

    // 1. Background silky vertical gradient
    let bgGrad = CGGradient(colorsSpace: cs, colors: [theme.bgTop, theme.bgBot] as CFArray, locations: [0, 1])!
    ctx.drawLinearGradient(bgGrad, start: CGPoint(x: card.midX, y: card.maxY), end: CGPoint(x: card.midX, y: card.minY), options: [])

    // 2. Soft atmospheric glow behind the mountain & stream nexus
    let aura = CGGradient(colorsSpace: cs, colors: [theme.ambientGlow, rgba(0, 0, 0, 0)] as CFArray, locations: [0, 1])!
    ctx.drawRadialGradient(
        aura,
        startCenter: CGPoint(x: card.midX, y: card.minY + card.height * 0.44),
        startRadius: card.width * 0.04,
        endCenter: CGPoint(x: card.midX, y: card.minY + card.height * 0.44),
        endRadius: card.width * 0.56,
        options: []
    )

    // 3. Delicate moon orb (高山明月) in upper-right sky
    let moonR = card.width * 0.088
    let moonC = CGPoint(x: card.minX + card.width * 0.70, y: card.minY + card.height * 0.72)
    ctx.addEllipse(in: CGRect(x: moonC.x - moonR, y: moonC.y - moonR, width: moonR * 2, height: moonR * 2))
    ctx.setFillColor(theme.moonColor)
    ctx.fillPath()

    // Optional delicate vermilion Chinese seal dot (朱砂落款点睛)
    if let seal = theme.sealColor {
        let sr = card.width * 0.028
        let sc = CGPoint(x: card.minX + card.width * 0.76, y: card.minY + card.height * 0.75)
        let sRect = CGRect(x: sc.x - sr, y: sc.y - sr, width: sr * 2, height: sr * 2)
        ctx.addPath(CGPath(roundedRect: sRect, cornerWidth: sr * 0.48, cornerHeight: sr * 0.48, transform: nil))
        ctx.setFillColor(seal)
        ctx.fillPath()
    }

    let u = card.width / 1000.0
    let ox = card.minX
    let oy = card.minY

    if theme.style == .classicLandscape {
        // 4A. Distant misty right mountain ridge (远山淡影)
        let backPeak = CGMutablePath()
        backPeak.move(to: CGPoint(x: ox + 360 * u, y: oy + 410 * u))
        backPeak.addQuadCurve(to: CGPoint(x: ox + 645 * u, y: oy + 650 * u), control: CGPoint(x: ox + 555 * u, y: oy + 600 * u))
        backPeak.addQuadCurve(to: CGPoint(x: ox + 685 * u, y: oy + 650 * u), control: CGPoint(x: ox + 665 * u, y: oy + 672 * u))
        backPeak.addQuadCurve(to: CGPoint(x: ox + 905 * u, y: oy + 410 * u), control: CGPoint(x: ox + 785 * u, y: oy + 540 * u))
        backPeak.closeSubpath()

        ctx.saveGState()
        ctx.addPath(backPeak)
        ctx.clip()
        let bpGrad = CGGradient(colorsSpace: cs, colors: [theme.backPeakTop, theme.backPeakBot] as CFArray, locations: [0, 1])!
        ctx.drawLinearGradient(bpGrad, start: CGPoint(x: ox + 665 * u, y: oy + 675 * u), end: CGPoint(x: ox + 665 * u, y: oy + 410 * u), options: [])
        ctx.restoreGState()

        // 4B. Sculpted primary left-center mountain peak (高山主峰 — softly rounded geometric crest)
        let frontPeak = CGMutablePath()
        frontPeak.move(to: CGPoint(x: ox + 110 * u, y: oy + 405 * u))
        frontPeak.addCurve(
            to: CGPoint(x: ox + 422 * u, y: oy + 764 * u),
            control1: CGPoint(x: ox + 225 * u, y: oy + 540 * u),
            control2: CGPoint(x: ox + 340 * u, y: oy + 725 * u)
        )
        frontPeak.addQuadCurve(
            to: CGPoint(x: ox + 474 * u, y: oy + 764 * u),
            control: CGPoint(x: ox + 448 * u, y: oy + 796 * u)
        )
        frontPeak.addCurve(
            to: CGPoint(x: ox + 790 * u, y: oy + 405 * u),
            control1: CGPoint(x: ox + 556 * u, y: oy + 725 * u),
            control2: CGPoint(x: ox + 675 * u, y: oy + 540 * u)
        )
        frontPeak.closeSubpath()

        ctx.saveGState()
        ctx.setShadow(offset: CGSize(width: 0, height: -10 * u), blur: 26 * u, color: rgba(0, 0, 0, 0.22))
        ctx.beginTransparencyLayer(auxiliaryInfo: nil)
        ctx.addPath(frontPeak)
        ctx.clip()
        let fpGrad = CGGradient(colorsSpace: cs, colors: [theme.frontPeakTop, theme.frontPeakBot] as CFArray, locations: [0, 1])!
        ctx.drawLinearGradient(fpGrad, start: CGPoint(x: ox + 448 * u, y: oy + 796 * u), end: CGPoint(x: ox + 448 * u, y: oy + 400 * u), options: [])
        ctx.endTransparencyLayer()
        ctx.restoreGState()

        // Subtle sunlit ridge crease dividing light & shadow faces of the main peak
        let ridge = CGMutablePath()
        ridge.move(to: CGPoint(x: ox + 448 * u, y: oy + 772 * u))
        ridge.addQuadCurve(to: CGPoint(x: ox + 530 * u, y: oy + 412 * u), control: CGPoint(x: ox + 492 * u, y: oy + 592 * u))
        ridge.addLine(to: CGPoint(x: ox + 786 * u, y: oy + 412 * u))
        ridge.closeSubpath()
        ctx.saveGState()
        ctx.addPath(frontPeak)
        ctx.clip()
        ctx.addPath(ridge)
        ctx.setFillColor(rgba(0, 0, 0, 0.085))
        ctx.fillPath()
        ctx.restoreGState()

        // 5. Three Graceful Flowing Water / Resonant Soundwave Ribbons (高山流水 · 知音共振)
        let w1 = CGMutablePath()
        w1.move(to: CGPoint(x: ox + 135 * u, y: oy + 365 * u))
        w1.addCurve(
            to: CGPoint(x: ox + 505 * u, y: oy + 372 * u),
            control1: CGPoint(x: ox + 265 * u, y: oy + 455 * u),
            control2: CGPoint(x: ox + 375 * u, y: oy + 295 * u)
        )
        w1.addCurve(
            to: CGPoint(x: ox + 865 * u, y: oy + 365 * u),
            control1: CGPoint(x: ox + 635 * u, y: oy + 450 * u),
            control2: CGPoint(x: ox + 745 * u, y: oy + 312 * u)
        )
        drawFlowingRibbon(ctx: ctx, path: w1, lineWidth: 42 * u, colors: theme.wave1, bounds: card, glow: theme.ambientGlow)

        let w2 = CGMutablePath()
        w2.move(to: CGPoint(x: ox + 190 * u, y: oy + 270 * u))
        w2.addCurve(
            to: CGPoint(x: ox + 515 * u, y: oy + 275 * u),
            control1: CGPoint(x: ox + 310 * u, y: oy + 345 * u),
            control2: CGPoint(x: ox + 405 * u, y: oy + 210 * u)
        )
        w2.addCurve(
            to: CGPoint(x: ox + 810 * u, y: oy + 270 * u),
            control1: CGPoint(x: ox + 625 * u, y: oy + 340 * u),
            control2: CGPoint(x: ox + 715 * u, y: oy + 225 * u)
        )
        drawFlowingRibbon(ctx: ctx, path: w2, lineWidth: 32 * u, colors: theme.wave2, bounds: card)

        let w3 = CGMutablePath()
        w3.move(to: CGPoint(x: ox + 275 * u, y: oy + 188 * u))
        w3.addCurve(
            to: CGPoint(x: ox + 725 * u, y: oy + 188 * u),
            control1: CGPoint(x: ox + 420 * u, y: oy + 245 * u),
            control2: CGPoint(x: ox + 580 * u, y: oy + 135 * u)
        )
        drawFlowingRibbon(ctx: ctx, path: w3, lineWidth: 22 * u, colors: theme.wave3, bounds: card)
    } else {
        // Ultra-minimal continuous single-stroke mountain peak melting into twin flowing harmonic waves
        let peakStroke = CGMutablePath()
        peakStroke.move(to: CGPoint(x: ox + 145 * u, y: oy + 425 * u))
        peakStroke.addCurve(
            to: CGPoint(x: ox + 425 * u, y: oy + 762 * u),
            control1: CGPoint(x: ox + 265 * u, y: oy + 432 * u),
            control2: CGPoint(x: ox + 345 * u, y: oy + 762 * u)
        )
        peakStroke.addCurve(
            to: CGPoint(x: ox + 625 * u, y: oy + 538 * u),
            control1: CGPoint(x: ox + 498 * u, y: oy + 762 * u),
            control2: CGPoint(x: ox + 548 * u, y: oy + 538 * u)
        )
        peakStroke.addCurve(
            to: CGPoint(x: ox + 715 * u, y: oy + 636 * u),
            control1: CGPoint(x: ox + 668 * u, y: oy + 538 * u),
            control2: CGPoint(x: ox + 685 * u, y: oy + 636 * u)
        )
        peakStroke.addCurve(
            to: CGPoint(x: ox + 855 * u, y: oy + 425 * u),
            control1: CGPoint(x: ox + 755 * u, y: oy + 636 * u),
            control2: CGPoint(x: ox + 790 * u, y: oy + 432 * u)
        )
        drawFlowingRibbon(ctx: ctx, path: peakStroke, lineWidth: 38 * u, colors: [theme.frontPeakTop, theme.frontPeakBot], bounds: card, glow: theme.ambientGlow)

        let stream1 = CGMutablePath()
        stream1.move(to: CGPoint(x: ox + 150 * u, y: oy + 325 * u))
        stream1.addCurve(
            to: CGPoint(x: ox + 500 * u, y: oy + 325 * u),
            control1: CGPoint(x: ox + 275 * u, y: oy + 410 * u),
            control2: CGPoint(x: ox + 380 * u, y: oy + 245 * u)
        )
        stream1.addCurve(
            to: CGPoint(x: ox + 850 * u, y: oy + 325 * u),
            control1: CGPoint(x: ox + 620 * u, y: oy + 405 * u),
            control2: CGPoint(x: ox + 735 * u, y: oy + 255 * u)
        )
        drawFlowingRibbon(ctx: ctx, path: stream1, lineWidth: 32 * u, colors: theme.wave2, bounds: card, glow: theme.ambientGlow)

        let stream2 = CGMutablePath()
        stream2.move(to: CGPoint(x: ox + 245 * u, y: oy + 218 * u))
        stream2.addCurve(
            to: CGPoint(x: ox + 755 * u, y: oy + 218 * u),
            control1: CGPoint(x: ox + 415 * u, y: oy + 286 * u),
            control2: CGPoint(x: ox + 585 * u, y: oy + 152 * u)
        )
        drawFlowingRibbon(ctx: ctx, path: stream2, lineWidth: 22 * u, colors: theme.wave3, bounds: card)
    }

    // 6. Refined Apple-style inner specular rim highlight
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
let webIconsDir = "\(repoRoot)/lyra/web/assets/icons"
let iconsetDir  = "\(repoRoot)/desktop/macos/Lyra.iconset"
let mobIconPath = "\(repoRoot)/mobile/www/icon.png"

let fm = FileManager.default
try? fm.createDirectory(atPath: macIconsDir, withIntermediateDirectories: true)
try? fm.createDirectory(atPath: webIconsDir, withIntermediateDirectories: true)
try? fm.removeItem(atPath: iconsetDir)
try? fm.createDirectory(atPath: iconsetDir, withIntermediateDirectories: true)

// Remove legacy gaudy gold / old icons so user only sees clean Attune minimalist icons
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
    let img256 = resized(img1024, to: 256)
    savePNG(img256, to: "\(webIconsDir)/\(theme.id).png")

    if theme.id == "attune_ink" {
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
    print("Rendered \(theme.id) (1024px + 256px)")
}
print("ALL 9 ATTUNE MINIMALIST MOUNTAIN-STREAM ICONS GENERATED!")
