import Cocoa
import CoreGraphics

// ============================================================================
// Lyra (天琴) Flagship Studio Icon Generator (Apple CoreGraphics · 10 Editions)
// Sculptural Tapered Harmonic Lyre Crest + Machined Glass/Metallic Depth
// Generates 1024px macOS Dock/Finder icons, 256px UI previews, AppIcon.icns,
// and synchronizes the flagship icon to mobile/www/icon.png.
// ============================================================================

let cs = CGColorSpaceCreateDeviceRGB()

func rgba(_ r: CGFloat, _ g: CGFloat, _ b: CGFloat, _ a: CGFloat = 1.0) -> CGColor {
    CGColor(colorSpace: cs, components: [r, g, b, a])!
}

/// Builds the iconic sculpted variable-width Lyra twin wings path (centered at 0,0)
func buildSculptedLyreWings() -> CGPath {
    let p = CGMutablePath()

    // Left graceful tapered wing (sculptural calligraphic silhouette)
    p.move(to: CGPoint(x: 0, y: -186))
    p.addCurve(to: CGPoint(x: -162, y: -12),
               control1: CGPoint(x: -102, y: -180),
               control2: CGPoint(x: -178, y: -108))
    p.addCurve(to: CGPoint(x: -96, y: 184),
               control1: CGPoint(x: -148, y: 74),
               control2: CGPoint(x: -162, y: 142))
    // Sculpted curled apex tip
    p.addCurve(to: CGPoint(x: -74, y: 170),
               control1: CGPoint(x: -82, y: 194),
               control2: CGPoint(x: -66, y: 184))
    // Inner sleek return curve (tapered thickness!)
    p.addCurve(to: CGPoint(x: -116, y: -6),
               control1: CGPoint(x: -118, y: 118),
               control2: CGPoint(x: -112, y: 58))
    p.addCurve(to: CGPoint(x: 0, y: -136),
               control1: CGPoint(x: -120, y: -76),
               control2: CGPoint(x: -72, y: -132))

    // Mirror seamlessly across the right wing
    p.addCurve(to: CGPoint(x: 116, y: -6),
               control1: CGPoint(x: 72, y: -132),
               control2: CGPoint(x: 120, y: -76))
    p.addCurve(to: CGPoint(x: 74, y: 170),
               control1: CGPoint(x: 112, y: 58),
               control2: CGPoint(x: 118, y: 118))
    p.addCurve(to: CGPoint(x: 96, y: 184),
               control1: CGPoint(x: 66, y: 184),
               control2: CGPoint(x: 82, y: 194))
    p.addCurve(to: CGPoint(x: 162, y: -12),
               control1: CGPoint(x: 162, y: 142),
               control2: CGPoint(x: 148, y: 74))
    p.addCurve(to: CGPoint(x: 0, y: -186),
               control1: CGPoint(x: 178, y: -108),
               control2: CGPoint(x: 102, y: -180))
    p.closeSubpath()

    // Faceted acoustic base jewel pedestal
    let base = CGMutablePath()
    base.move(to: CGPoint(x: -54, y: -184))
    base.addLine(to: CGPoint(x: 54, y: -184))
    base.addCurve(to: CGPoint(x: 34, y: -214),
                  control1: CGPoint(x: 50, y: -206),
                  control2: CGPoint(x: 42, y: -214))
    base.addLine(to: CGPoint(x: -34, y: -214))
    base.addCurve(to: CGPoint(x: -54, y: -184),
                  control1: CGPoint(x: -42, y: -214),
                  control2: CGPoint(x: -50, y: -206))
    base.closeSubpath()
    p.addPath(base)

    return p
}

/// Draws 5 golden-ratio harmonic soundwave resonance bars + sculptural Lyre wings with gradient fill & specular edge rim
func drawSculpturalLyra(
    ctx: CGContext,
    cx: CGFloat,
    cy: CGFloat,
    scale: CGFloat,
    wingColors: [CGColor],
    barColors: [CGColor],
    barGlow: CGColor? = nil,
    rimColor: CGColor = rgba(1, 1, 1, 0.55),
    shadowAlpha: CGFloat = 0.48
) {
    ctx.saveGState()
    ctx.translateBy(x: cx, y: cy)
    ctx.scaleBy(x: scale, y: scale)

    // 1. Optional luminous acoustic aura behind the resonance bars
    if let glow = barGlow {
        let g = CGGradient(colorsSpace: cs, colors: [glow, rgba(0, 0, 0, 0)] as CFArray, locations: [0, 1])!
        ctx.drawRadialGradient(g, startCenter: CGPoint(x: 0, y: 24), startRadius: 8, endCenter: CGPoint(x: 0, y: 24), endRadius: 195, options: [])
    }

    // 2. Five Golden-Ratio Harmonic Soundwave Bars inside the Lyre
    let barSpecs: [(CGFloat, CGFloat, CGFloat)] = [
        (-62, 16, 118),
        (-31, 17, 190),
        (  0, 19, 256),
        ( 31, 17, 178),
        ( 62, 16, 108),
    ]
    let barsPath = CGMutablePath()
    for (bx, bw, bh) in barSpecs {
        let rect = CGRect(x: bx - bw / 2, y: 26 - bh / 2, width: bw, height: bh)
        barsPath.addRoundedRect(in: rect, cornerWidth: bw / 2, cornerHeight: bw / 2)
    }

    ctx.saveGState()
    if shadowAlpha > 0 {
        ctx.setShadow(offset: CGSize(width: 0, height: -10), blur: 22, color: rgba(0, 0, 0, shadowAlpha * 0.85))
    }
    ctx.beginTransparencyLayer(auxiliaryInfo: nil)
    ctx.addPath(barsPath)
    ctx.clip()
    let bGrad = CGGradient(colorsSpace: cs, colors: barColors as CFArray, locations: nil)!
    ctx.drawLinearGradient(bGrad, start: CGPoint(x: -70, y: 170), end: CGPoint(x: 70, y: -115), options: [])
    ctx.endTransparencyLayer()
    ctx.restoreGState()

    // Crisp specular highlight on the harmonic bars
    ctx.saveGState()
    ctx.addPath(barsPath)
    ctx.setStrokeColor(rgba(1, 1, 1, 0.34))
    ctx.setLineWidth(1.8)
    ctx.strokePath()
    ctx.restoreGState()

    // 3. Sculpted Tapered Lyre Wings with 3D Metallic/Crystal Gradient
    let wings = buildSculptedLyreWings()

    ctx.saveGState()
    if shadowAlpha > 0 {
        ctx.setShadow(offset: CGSize(width: 0, height: -14), blur: 28, color: rgba(0, 0, 0, shadowAlpha))
    }
    ctx.beginTransparencyLayer(auxiliaryInfo: nil)
    ctx.addPath(wings)
    ctx.clip()
    let wGrad = CGGradient(colorsSpace: cs, colors: wingColors as CFArray, locations: nil)!
    ctx.drawLinearGradient(wGrad, start: CGPoint(x: -170, y: 200), end: CGPoint(x: 170, y: -220), options: [])
    ctx.endTransparencyLayer()
    ctx.restoreGState()

    // Precision specular edge rim light on wings
    ctx.saveGState()
    ctx.addPath(wings)
    ctx.setStrokeColor(rimColor)
    ctx.setLineWidth(2.4)
    ctx.strokePath()
    ctx.restoreGState()

    // Delicate 4-point star sparkle at crown apex
    let star = CGMutablePath()
    let sy: CGFloat = 198
    star.move(to: CGPoint(x: 0, y: sy + 16))
    star.addQuadCurve(to: CGPoint(x: 14, y: sy), control: CGPoint(x: 3, y: sy + 3))
    star.addQuadCurve(to: CGPoint(x: 0, y: sy - 16), control: CGPoint(x: 3, y: sy - 3))
    star.addQuadCurve(to: CGPoint(x: -14, y: sy), control: CGPoint(x: -3, y: sy - 3))
    star.addQuadCurve(to: CGPoint(x: 0, y: sy + 16), control: CGPoint(x: -3, y: sy + 3))
    star.closeSubpath()
    ctx.addPath(star)
    ctx.setFillColor(barColors.first ?? rgba(1, 1, 1, 0.9))
    ctx.fillPath()

    ctx.restoreGState()
}

/// Draws a precision studio hi-fi vinyl platter with micro-grooves & conical iridescent sheen
func drawHiFiVinyl(ctx: CGContext, cx: CGFloat, cy: CGFloat, r: CGFloat, iridescent: Bool) {
    let rect = CGRect(x: cx - r, y: cy - r, width: r * 2, height: r * 2)
    ctx.saveGState()
    ctx.setShadow(offset: CGSize(width: 0, height: -20), blur: 38, color: rgba(0, 0, 0, 0.65))
    ctx.addEllipse(in: rect)
    ctx.setFillColor(rgba(0.04, 0.045, 0.06, 1.0))
    ctx.fillPath()
    ctx.restoreGState()

    ctx.saveGState()
    ctx.addEllipse(in: rect)
    ctx.clip()

    let base = CGGradient(colorsSpace: cs, colors: [
        rgba(0.14, 0.15, 0.19), rgba(0.055, 0.06, 0.08), rgba(0.025, 0.028, 0.038),
    ] as CFArray, locations: [0, 0.55, 1])!
    ctx.drawLinearGradient(base, start: CGPoint(x: cx - r, y: cy + r), end: CGPoint(x: cx + r, y: cy - r), options: [])

    // Conical anisotropic studio reflections (dual opposing lobes)
    for (angDeg, col) in [
        (38.0, iridescent ? rgba(0.50, 0.86, 1.0, 0.24) : rgba(0.98, 0.88, 0.72, 0.18)),
        (218.0, iridescent ? rgba(0.76, 0.56, 1.0, 0.20) : rgba(1.0, 0.92, 0.78, 0.16)),
    ] as [(CGFloat, CGColor)] {
        ctx.saveGState()
        ctx.translateBy(x: cx, y: cy)
        ctx.rotate(by: angDeg * .pi / 180.0)
        let wedge = CGMutablePath()
        wedge.move(to: .zero)
        wedge.addArc(center: .zero, radius: r + 12, startAngle: -0.36, endAngle: 0.36, clockwise: false)
        wedge.closeSubpath()
        ctx.addPath(wedge)
        ctx.clip()
        let sheen = CGGradient(colorsSpace: cs, colors: [rgba(1, 1, 1, 0), col, rgba(1, 1, 1, 0)] as CFArray, locations: [0, 0.5, 1])!
        ctx.drawLinearGradient(sheen, start: CGPoint(x: 0, y: -135), end: CGPoint(x: 0, y: 135), options: [])
        ctx.restoreGState()
    }

    // Fine audiophile micro-grooves
    for gr in stride(from: r * 0.48, through: r * 0.96, by: 10.5) {
        ctx.addEllipse(in: CGRect(x: cx - gr, y: cy - gr, width: gr * 2, height: gr * 2))
        let alpha: CGFloat = (Int(gr) % 3 == 0) ? 0.095 : 0.042
        ctx.setStrokeColor(rgba(1, 1, 1, alpha))
        ctx.setLineWidth(1.2)
        ctx.strokePath()
    }
    ctx.restoreGState()
}

/// Draws a frosted circular optical lens inside the icon card
func drawOpticalGlassDisc(ctx: CGContext, cx: CGFloat, cy: CGFloat, r: CGFloat, tintAlpha: CGFloat = 0.16) {
    let rect = CGRect(x: cx - r, y: cy - r, width: r * 2, height: r * 2)
    ctx.saveGState()
    ctx.setShadow(offset: CGSize(width: 0, height: -14), blur: 32, color: rgba(0, 0, 0, 0.32))
    ctx.addEllipse(in: rect)
    ctx.setFillColor(rgba(1, 1, 1, tintAlpha))
    ctx.fillPath()
    ctx.restoreGState()

    // Inner vertical lens gloss
    ctx.saveGState()
    ctx.addEllipse(in: rect)
    ctx.clip()
    let gloss = CGGradient(colorsSpace: cs, colors: [
        rgba(1, 1, 1, 0.32), rgba(1, 1, 1, 0.04), rgba(1, 1, 1, 0.0), rgba(1, 1, 1, 0.14),
    ] as CFArray, locations: [0, 0.42, 0.72, 1])!
    ctx.drawLinearGradient(gloss, start: CGPoint(x: cx, y: cy + r), end: CGPoint(x: cx, y: cy - r), options: [])
    ctx.restoreGState()

    // Specular rim stroke
    ctx.addEllipse(in: rect)
    ctx.setStrokeColor(rgba(1, 1, 1, 0.42))
    ctx.setLineWidth(3.0)
    ctx.strokePath()
}

func renderIconAt1024(style: String) -> NSBitmapImageRep {
    let pixelSize = 1024
    let rep = NSBitmapImageRep(
        bitmapDataPlanes: nil, pixelsWide: pixelSize, pixelsHigh: pixelSize,
        bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false,
        colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0
    )!
    rep.size = NSSize(width: pixelSize, height: pixelSize)

    NSGraphicsContext.saveGraphicsState()
    let nsCtx = NSGraphicsContext(bitmapImageRep: rep)!
    NSGraphicsContext.current = nsCtx
    let ctx = nsCtx.cgContext
    ctx.setAllowsAntialiasing(true)
    ctx.setShouldAntialias(true)
    ctx.interpolationQuality = .high

    let cardRect = CGRect(x: 96, y: 96, width: 832, height: 832)
    let cardRadius: CGFloat = 188
    let cardPath = CGPath(roundedRect: cardRect, cornerWidth: cardRadius, cornerHeight: cardRadius, transform: nil)

    // Grounded macOS squircle drop shadow
    ctx.saveGState()
    ctx.setShadow(offset: CGSize(width: 0, height: -22), blur: 44, color: rgba(0.01, 0.02, 0.06, style == "minimal_porcelain" ? 0.22 : 0.48))
    ctx.addPath(cardPath)
    ctx.setFillColor(style == "minimal_porcelain" ? rgba(0.96, 0.965, 0.98) : rgba(0.04, 0.05, 0.09))
    ctx.fillPath()
    ctx.restoreGState()

    ctx.saveGState()
    ctx.addPath(cardPath)
    ctx.clip()

    switch style {
    case "mac_classic":
        // 1. Flagship Obsidian Sapphire Liquid-Crystal Crest (Default Mac & Mobile Icon)
        let bg = CGGradient(colorsSpace: cs, colors: [
            rgba(0.11, 0.16, 0.34), rgba(0.055, 0.08, 0.18), rgba(0.028, 0.036, 0.085),
        ] as CFArray, locations: [0, 0.52, 1])!
        ctx.drawLinearGradient(bg, start: CGPoint(x: 120, y: 920), end: CGPoint(x: 904, y: 100), options: [])

        // Volumetric cyan-indigo prism aura
        let g1 = CGGradient(colorsSpace: cs, colors: [rgba(0.22, 0.82, 1.0, 0.38), rgba(0.22, 0.82, 1.0, 0)] as CFArray, locations: [0, 1])!
        ctx.drawRadialGradient(g1, startCenter: CGPoint(x: 260, y: 800), startRadius: 0, endCenter: CGPoint(x: 260, y: 800), endRadius: 520, options: [])
        let g2 = CGGradient(colorsSpace: cs, colors: [rgba(0.52, 0.36, 1.0, 0.38), rgba(0.52, 0.36, 1.0, 0)] as CFArray, locations: [0, 1])!
        ctx.drawRadialGradient(g2, startCenter: CGPoint(x: 780, y: 240), startRadius: 0, endCenter: CGPoint(x: 780, y: 240), endRadius: 480, options: [])

        // Subtle acoustic harmonic rings
        for (r, a) in [(352.0, 0.10), (306.0, 0.18)] as [(CGFloat, CGFloat)] {
            ctx.addEllipse(in: CGRect(x: 512 - r, y: 512 - r, width: r * 2, height: r * 2))
            ctx.setStrokeColor(rgba(0.68, 0.88, 1.0, a))
            ctx.setLineWidth(2.4)
            ctx.strokePath()
        }

        drawOpticalGlassDisc(ctx: ctx, cx: 512, cy: 512, r: 288, tintAlpha: 0.08)

        drawSculpturalLyra(
            ctx: ctx, cx: 512, cy: 520, scale: 1.24,
            wingColors: [rgba(1.0, 1.0, 1.0), rgba(0.84, 0.92, 1.0), rgba(0.62, 0.74, 0.94)],
            barColors: [rgba(0.42, 0.96, 1.0), rgba(0.36, 0.68, 1.0), rgba(0.64, 0.52, 1.0)],
            barGlow: rgba(0.32, 0.84, 1.0, 0.42),
            rimColor: rgba(1, 1, 1, 0.65)
        )

    case "liquid_glass":
        // 2. macOS Tahoe / VisionOS Holographic Refractive Liquid Glass
        let bg = CGGradient(colorsSpace: cs, colors: [
            rgba(0.18, 0.48, 1.0), rgba(0.12, 0.78, 0.94), rgba(0.54, 0.36, 1.0),
        ] as CFArray, locations: [0, 0.48, 1])!
        ctx.drawLinearGradient(bg, start: CGPoint(x: 110, y: 920), end: CGPoint(x: 910, y: 100), options: [])

        let c1 = CGGradient(colorsSpace: cs, colors: [rgba(0.56, 1.0, 0.96, 0.65), rgba(0.56, 1.0, 0.96, 0)] as CFArray, locations: [0, 1])!
        ctx.drawRadialGradient(c1, startCenter: CGPoint(x: 240, y: 800), startRadius: 0, endCenter: CGPoint(x: 240, y: 800), endRadius: 480, options: [])
        let c2 = CGGradient(colorsSpace: cs, colors: [rgba(1.0, 0.66, 0.92, 0.58), rgba(1.0, 0.66, 0.92, 0)] as CFArray, locations: [0, 1])!
        ctx.drawRadialGradient(c2, startCenter: CGPoint(x: 790, y: 240), startRadius: 0, endCenter: CGPoint(x: 790, y: 240), endRadius: 480, options: [])

        drawOpticalGlassDisc(ctx: ctx, cx: 512, cy: 512, r: 304, tintAlpha: 0.22)

        drawSculpturalLyra(
            ctx: ctx, cx: 512, cy: 520, scale: 1.24,
            wingColors: [rgba(1, 1, 1, 0.98), rgba(0.92, 0.97, 1.0, 0.92), rgba(0.84, 0.92, 1.0, 0.88)],
            barColors: [rgba(1, 1, 1, 0.98), rgba(0.74, 0.98, 1.0, 0.95), rgba(0.92, 0.82, 1.0, 0.95)],
            barGlow: rgba(1, 1, 1, 0.42),
            rimColor: rgba(1, 1, 1, 0.82),
            shadowAlpha: 0.28
        )

    case "minimal_porcelain":
        // 3. Sculpted Apple Alabaster Ceramic & Anodized Graphite Crest
        let bg = CGGradient(colorsSpace: cs, colors: [
            rgba(1.0, 1.0, 1.0), rgba(0.955, 0.962, 0.980), rgba(0.905, 0.918, 0.948),
        ] as CFArray, locations: [0, 0.55, 1])!
        ctx.drawLinearGradient(bg, start: CGPoint(x: 512, y: 928), end: CGPoint(x: 512, y: 96), options: [])

        // Sculpted recessed ceramic dish
        let dish = CGRect(x: 206, y: 206, width: 612, height: 612)
        ctx.saveGState()
        ctx.addEllipse(in: dish)
        ctx.clip()
        let dishGrad = CGGradient(colorsSpace: cs, colors: [
            rgba(0.87, 0.89, 0.93, 0.58), rgba(0.96, 0.97, 0.99, 0.72), rgba(1, 1, 1, 0.95),
        ] as CFArray, locations: [0, 0.52, 1])!
        ctx.drawLinearGradient(dishGrad, start: CGPoint(x: 512, y: 818), end: CGPoint(x: 512, y: 206), options: [])
        ctx.restoreGState()
        ctx.addEllipse(in: dish)
        ctx.setStrokeColor(rgba(0.10, 0.14, 0.24, 0.08)); ctx.setLineWidth(3.0); ctx.strokePath()

        drawSculpturalLyra(
            ctx: ctx, cx: 512, cy: 520, scale: 1.24,
            wingColors: [rgba(0.20, 0.22, 0.28), rgba(0.10, 0.11, 0.15), rgba(0.05, 0.06, 0.09)],
            barColors: [rgba(0.22, 0.46, 1.0), rgba(0.42, 0.36, 0.96), rgba(0.12, 0.72, 0.95)],
            barGlow: rgba(0.32, 0.52, 1.0, 0.18),
            rimColor: rgba(1, 1, 1, 0.32),
            shadowAlpha: 0.24
        )

    case "walnut_hifi":
        // 4. Studio Flagship Carbon-Walnut Hi-Fi Turntable & Machined Titanium Tonearm
        let bg = CGGradient(colorsSpace: cs, colors: [
            rgba(0.20, 0.16, 0.14), rgba(0.11, 0.09, 0.08), rgba(0.055, 0.045, 0.04),
        ] as CFArray, locations: [0, 0.55, 1])!
        ctx.drawLinearGradient(bg, start: CGPoint(x: 130, y: 910), end: CGPoint(x: 890, y: 110), options: [])
        let warm = CGGradient(colorsSpace: cs, colors: [rgba(0.92, 0.74, 0.44, 0.22), rgba(0.92, 0.74, 0.44, 0)] as CFArray, locations: [0, 1])!
        ctx.drawRadialGradient(warm, startCenter: CGPoint(x: 340, y: 780), startRadius: 0, endCenter: CGPoint(x: 340, y: 780), endRadius: 480, options: [])

        let cx: CGFloat = 486, cy: CGFloat = 506
        drawHiFiVinyl(ctx: ctx, cx: cx, cy: cy, r: 308, iridescent: false)
        // Satin machined brass platter rim
        ctx.addEllipse(in: CGRect(x: cx - 312, y: cy - 312, width: 624, height: 624))
        ctx.setStrokeColor(rgba(0.92, 0.78, 0.50, 0.55)); ctx.setLineWidth(6.0); ctx.strokePath()

        // Center satin-gold puck with miniature sculpted Lyre
        let lr: CGFloat = 132
        let lRect = CGRect(x: cx - lr, y: cy - lr, width: lr * 2, height: lr * 2)
        ctx.saveGState(); ctx.addEllipse(in: lRect); ctx.clip()
        let puck = CGGradient(colorsSpace: cs, colors: [
            rgba(0.99, 0.91, 0.68), rgba(0.84, 0.66, 0.34), rgba(0.58, 0.42, 0.18),
        ] as CFArray, locations: [0, 0.54, 1])!
        ctx.drawLinearGradient(puck, start: CGPoint(x: cx - lr, y: cy + lr), end: CGPoint(x: cx + lr, y: cy - lr), options: [])
        ctx.restoreGState()

        drawSculpturalLyra(
            ctx: ctx, cx: cx, cy: cy + 4, scale: 0.46,
            wingColors: [rgba(0.14, 0.10, 0.06), rgba(0.06, 0.04, 0.02)],
            barColors: [rgba(0.18, 0.12, 0.07), rgba(0.08, 0.05, 0.03)],
            rimColor: rgba(1, 0.94, 0.78, 0.35),
            shadowAlpha: 0.15
        )

        // Precision machined titanium tonearm
        let pivot = CGPoint(x: 800, y: 774), elbow = CGPoint(x: 786, y: 540), tip = CGPoint(x: 722, y: 438)
        ctx.saveGState()
        ctx.setShadow(offset: CGSize(width: -6, height: -12), blur: 20, color: rgba(0, 0, 0, 0.62))
        ctx.addEllipse(in: CGRect(x: pivot.x - 46, y: pivot.y - 46, width: 92, height: 92))
        ctx.setFillColor(rgba(0.76, 0.72, 0.66)); ctx.fillPath()
        let arm = CGMutablePath(); arm.move(to: pivot); arm.addLine(to: elbow); arm.addLine(to: tip)
        ctx.addPath(arm); ctx.setStrokeColor(rgba(0.92, 0.88, 0.82)); ctx.setLineWidth(16); ctx.setLineCap(.round); ctx.setLineJoin(.round); ctx.strokePath()
        ctx.saveGState(); ctx.translateBy(x: tip.x, y: tip.y); ctx.rotate(by: -0.56)
        ctx.addPath(CGPath(roundedRect: CGRect(x: -18, y: -34, width: 36, height: 54), cornerWidth: 10, cornerHeight: 10, transform: nil))
        ctx.setFillColor(rgba(0.18, 0.16, 0.14)); ctx.fillPath()
        ctx.addEllipse(in: CGRect(x: -5, y: -14, width: 10, height: 10)); ctx.setFillColor(rgba(0.98, 0.82, 0.45)); ctx.fillPath()
        ctx.restoreGState()
        ctx.addEllipse(in: CGRect(x: pivot.x - 20, y: pivot.y - 20, width: 40, height: 40))
        ctx.setFillColor(rgba(0.12, 0.11, 0.10)); ctx.fillPath()
        ctx.restoreGState()

    case "midnight_indigo":
        // 5. Cosmic Aurora Indigo & Orbital Starlight Silver
        let bg = CGGradient(colorsSpace: cs, colors: [
            rgba(0.08, 0.13, 0.30), rgba(0.04, 0.065, 0.165), rgba(0.018, 0.028, 0.085),
        ] as CFArray, locations: [0, 0.56, 1])!
        ctx.drawLinearGradient(bg, start: CGPoint(x: 160, y: 920), end: CGPoint(x: 860, y: 100), options: [])
        let neb = CGGradient(colorsSpace: cs, colors: [rgba(0.42, 0.62, 1.0, 0.32), rgba(0.42, 0.62, 1.0, 0)] as CFArray, locations: [0, 1])!
        ctx.drawRadialGradient(neb, startCenter: CGPoint(x: 512, y: 540), startRadius: 0, endCenter: CGPoint(x: 512, y: 540), endRadius: 430, options: [])

        // Twin tilted celestial orbital ellipses
        for (rot, alpha) in [(0.42, 0.30), (-0.42, 0.18)] as [(CGFloat, CGFloat)] {
            ctx.saveGState()
            ctx.translateBy(x: 512, y: 512)
            ctx.rotate(by: rot)
            ctx.addEllipse(in: CGRect(x: -355, y: -155, width: 710, height: 310))
            ctx.setStrokeColor(rgba(0.76, 0.88, 1.0, alpha))
            ctx.setLineWidth(2.6)
            ctx.strokePath()
            ctx.restoreGState()
        }

        drawSculpturalLyra(
            ctx: ctx, cx: 512, cy: 520, scale: 1.24,
            wingColors: [rgba(0.99, 1.0, 1.0), rgba(0.80, 0.88, 0.99), rgba(0.56, 0.68, 0.88)],
            barColors: [rgba(0.68, 0.92, 1.0), rgba(0.54, 0.72, 1.0), rgba(0.78, 0.64, 1.0)],
            barGlow: rgba(0.58, 0.82, 1.0, 0.36),
            rimColor: rgba(1, 1, 1, 0.68)
        )

    case "luxury_gold":
        // 6. Obsidian Piano Lacquer & Sculpted 24K Brushed Champagne Gold
        let bg = CGGradient(colorsSpace: cs, colors: [
            rgba(0.11, 0.10, 0.095), rgba(0.048, 0.045, 0.042), rgba(0.018, 0.016, 0.015),
        ] as CFArray, locations: [0, 0.55, 1])!
        ctx.drawLinearGradient(bg, start: CGPoint(x: 150, y: 910), end: CGPoint(x: 874, y: 110), options: [])
        let gGlow = CGGradient(colorsSpace: cs, colors: [rgba(0.98, 0.82, 0.44, 0.24), rgba(0.98, 0.82, 0.44, 0)] as CFArray, locations: [0, 1])!
        ctx.drawRadialGradient(gGlow, startCenter: CGPoint(x: 512, y: 540), startRadius: 0, endCenter: CGPoint(x: 512, y: 540), endRadius: 430, options: [])

        // Precision double chamfered gold frame
        ctx.addPath(CGPath(roundedRect: cardRect.insetBy(dx: 36, dy: 36), cornerWidth: 154, cornerHeight: 154, transform: nil))
        ctx.setStrokeColor(rgba(0.94, 0.78, 0.44, 0.52)); ctx.setLineWidth(3.2); ctx.strokePath()
        ctx.addEllipse(in: CGRect(x: 196, y: 196, width: 632, height: 632))
        ctx.setStrokeColor(rgba(0.94, 0.78, 0.44, 0.26)); ctx.setLineWidth(2.4); ctx.strokePath()

        drawSculpturalLyra(
            ctx: ctx, cx: 512, cy: 520, scale: 1.26,
            wingColors: [rgba(1.0, 0.95, 0.76), rgba(0.90, 0.72, 0.36), rgba(0.64, 0.46, 0.18)],
            barColors: [rgba(1.0, 0.97, 0.84), rgba(0.96, 0.80, 0.44), rgba(0.76, 0.56, 0.22)],
            barGlow: rgba(0.96, 0.78, 0.38, 0.32),
            rimColor: rgba(1.0, 0.96, 0.82, 0.65)
        )

    case "imperial_black_gold":
        // 7. SVIP Prestige — Swiss Haute Horlogerie Guilloché Dial & Rose-Gold Imperial Crown
        let bg = CGGradient(colorsSpace: cs, colors: [
            rgba(0.13, 0.115, 0.105), rgba(0.048, 0.043, 0.040), rgba(0.015, 0.013, 0.012),
        ] as CFArray, locations: [0, 0.52, 1])!
        ctx.drawLinearGradient(bg, start: CGPoint(x: 120, y: 900), end: CGPoint(x: 900, y: 120), options: [])

        // Sunburst guilloché micro-rays
        ctx.saveGState()
        ctx.translateBy(x: 512, y: 512)
        for i in 0..<90 {
            let ang = CGFloat(i) * (.pi * 2.0 / 90.0)
            ctx.move(to: .zero)
            ctx.addLine(to: CGPoint(x: cos(ang) * 440, y: sin(ang) * 440))
            ctx.setStrokeColor(rgba(0.98, 0.82, 0.52, i % 2 == 0 ? 0.06 : 0.022))
            ctx.setLineWidth(2.6)
            ctx.strokePath()
        }
        ctx.restoreGState()

        // Machined double rose-gold watch bezel + precision dial indices
        ctx.addEllipse(in: CGRect(x: 172, y: 172, width: 680, height: 680))
        ctx.setStrokeColor(rgba(0.96, 0.78, 0.48, 0.78)); ctx.setLineWidth(7.5); ctx.strokePath()
        ctx.addEllipse(in: CGRect(x: 194, y: 194, width: 636, height: 636))
        ctx.setStrokeColor(rgba(0.96, 0.78, 0.48, 0.30)); ctx.setLineWidth(2.2); ctx.strokePath()
        for i in 0..<60 {
            let a = CGFloat(i) * (.pi * 2.0 / 60.0)
            let major = (i % 5 == 0)
            let r1: CGFloat = major ? 294 : 304
            let r2: CGFloat = 315
            ctx.move(to: CGPoint(x: 512 + cos(a) * r1, y: 512 + sin(a) * r1))
            ctx.addLine(to: CGPoint(x: 512 + cos(a) * r2, y: 512 + sin(a) * r2))
            ctx.setStrokeColor(rgba(0.98, 0.84, 0.56, major ? 0.78 : 0.28))
            ctx.setLineWidth(major ? 3.4 : 1.4); ctx.strokePath()
        }

        // Sculpted 3-point Imperial Crown crest at 12 o'clock
        let crown = CGMutablePath()
        crown.move(to: CGPoint(x: 472, y: 746))
        crown.addLine(to: CGPoint(x: 460, y: 786))
        crown.addLine(to: CGPoint(x: 492, y: 766))
        crown.addLine(to: CGPoint(x: 512, y: 800))
        crown.addLine(to: CGPoint(x: 532, y: 766))
        crown.addLine(to: CGPoint(x: 564, y: 786))
        crown.addLine(to: CGPoint(x: 552, y: 746))
        crown.closeSubpath()
        ctx.addPath(crown)
        ctx.setFillColor(rgba(0.99, 0.86, 0.58, 0.96)); ctx.fillPath()

        drawSculpturalLyra(
            ctx: ctx, cx: 512, cy: 494, scale: 1.12,
            wingColors: [rgba(1.0, 0.94, 0.78), rgba(0.93, 0.71, 0.42), rgba(0.68, 0.45, 0.22)],
            barColors: [rgba(1.0, 0.96, 0.86), rgba(0.96, 0.78, 0.50), rgba(0.76, 0.52, 0.26)],
            barGlow: rgba(0.98, 0.76, 0.42, 0.30),
            rimColor: rgba(1.0, 0.95, 0.82, 0.65)
        )

    case "platinum_diamond":
        // 8. Prestige Platinum & Ice-Sapphire Diamond Edition
        let bg = CGGradient(colorsSpace: cs, colors: [
            rgba(0.24, 0.28, 0.36), rgba(0.12, 0.15, 0.21), rgba(0.06, 0.075, 0.115),
        ] as CFArray, locations: [0, 0.54, 1])!
        ctx.drawLinearGradient(bg, start: CGPoint(x: 140, y: 900), end: CGPoint(x: 880, y: 120), options: [])
        let spec = CGGradient(colorsSpace: cs, colors: [rgba(0.76, 0.90, 1.0, 0.32), rgba(0.76, 0.90, 1.0, 0)] as CFArray, locations: [0, 1])!
        ctx.drawRadialGradient(spec, startCenter: CGPoint(x: 310, y: 790), startRadius: 0, endCenter: CGPoint(x: 310, y: 790), endRadius: 540, options: [])

        ctx.addEllipse(in: CGRect(x: 178, y: 178, width: 668, height: 668))
        ctx.setStrokeColor(rgba(0.90, 0.95, 1.0, 0.72)); ctx.setLineWidth(9.0); ctx.strokePath()
        ctx.addEllipse(in: CGRect(x: 198, y: 198, width: 628, height: 628))
        ctx.setStrokeColor(rgba(0.32, 0.76, 1.0, 0.78)); ctx.setLineWidth(4.0); ctx.strokePath()

        for (dx, dy) in [(512.0, 800.0), (512.0, 224.0), (224.0, 512.0), (800.0, 512.0)] as [(CGFloat, CGFloat)] {
            let dPath = CGMutablePath()
            dPath.move(to: CGPoint(x: dx, y: dy + 18))
            dPath.addLine(to: CGPoint(x: dx + 13, y: dy))
            dPath.addLine(to: CGPoint(x: dx, y: dy - 18))
            dPath.addLine(to: CGPoint(x: dx - 13, y: dy))
            dPath.closeSubpath()
            ctx.addPath(dPath)
            ctx.setFillColor(rgba(0.94, 0.98, 1.0, 0.98)); ctx.fillPath()
        }

        drawSculpturalLyra(
            ctx: ctx, cx: 512, cy: 520, scale: 1.18,
            wingColors: [rgba(1, 1, 1), rgba(0.84, 0.90, 0.98), rgba(0.60, 0.70, 0.84)],
            barColors: [rgba(0.68, 0.95, 1.0), rgba(0.32, 0.74, 1.0), rgba(0.56, 0.62, 1.0)],
            barGlow: rgba(0.38, 0.80, 1.0, 0.36),
            rimColor: rgba(1, 1, 1, 0.78)
        )

    case "emerald_velvet":
        // 9. Prestige Emerald Enamel & Fluted Champagne Gold
        let bg = CGGradient(colorsSpace: cs, colors: [
            rgba(0.055, 0.32, 0.23), rgba(0.025, 0.175, 0.125), rgba(0.010, 0.08, 0.055),
        ] as CFArray, locations: [0, 0.56, 1])!
        ctx.drawLinearGradient(bg, start: CGPoint(x: 190, y: 920), end: CGPoint(x: 840, y: 100), options: [])
        let eg = CGGradient(colorsSpace: cs, colors: [rgba(0.22, 0.85, 0.60, 0.30), rgba(0.22, 0.85, 0.60, 0)] as CFArray, locations: [0, 1])!
        ctx.drawRadialGradient(eg, startCenter: CGPoint(x: 512, y: 540), startRadius: 0, endCenter: CGPoint(x: 512, y: 540), endRadius: 440, options: [])

        ctx.addEllipse(in: CGRect(x: 180, y: 180, width: 664, height: 664))
        ctx.setStrokeColor(rgba(0.95, 0.80, 0.48, 0.84)); ctx.setLineWidth(8.5); ctx.strokePath()
        ctx.addEllipse(in: CGRect(x: 202, y: 202, width: 620, height: 620))
        ctx.setStrokeColor(rgba(0.95, 0.80, 0.48, 0.28)); ctx.setLineWidth(2.4); ctx.strokePath()

        drawSculpturalLyra(
            ctx: ctx, cx: 512, cy: 520, scale: 1.22,
            wingColors: [rgba(1.0, 0.96, 0.78), rgba(0.92, 0.76, 0.42), rgba(0.68, 0.50, 0.20)],
            barColors: [rgba(0.72, 1.0, 0.88), rgba(0.98, 0.88, 0.56), rgba(0.84, 0.64, 0.28)],
            barGlow: rgba(0.28, 0.92, 0.68, 0.28),
            rimColor: rgba(1.0, 0.96, 0.82, 0.65)
        )

    case "crimson_royal":
        // 10. Royal Burgundy Opera Velvet & Sculpted Rose-Gold Crest
        let bg = CGGradient(colorsSpace: cs, colors: [
            rgba(0.40, 0.075, 0.14), rgba(0.21, 0.038, 0.075), rgba(0.095, 0.016, 0.034),
        ] as CFArray, locations: [0, 0.56, 1])!
        ctx.drawLinearGradient(bg, start: CGPoint(x: 180, y: 920), end: CGPoint(x: 840, y: 100), options: [])
        let glow = CGGradient(colorsSpace: cs, colors: [rgba(1.0, 0.62, 0.46, 0.26), rgba(1.0, 0.62, 0.46, 0)] as CFArray, locations: [0, 1])!
        ctx.drawRadialGradient(glow, startCenter: CGPoint(x: 512, y: 540), startRadius: 0, endCenter: CGPoint(x: 512, y: 540), endRadius: 440, options: [])

        ctx.addPath(CGPath(roundedRect: cardRect.insetBy(dx: 36, dy: 36), cornerWidth: 152, cornerHeight: 152, transform: nil))
        ctx.setStrokeColor(rgba(0.96, 0.80, 0.50, 0.48)); ctx.setLineWidth(3.2); ctx.strokePath()
        ctx.addEllipse(in: CGRect(x: 196, y: 196, width: 632, height: 632))
        ctx.setStrokeColor(rgba(0.96, 0.80, 0.50, 0.68)); ctx.setLineWidth(6.0); ctx.strokePath()

        drawSculpturalLyra(
            ctx: ctx, cx: 512, cy: 520, scale: 1.22,
            wingColors: [rgba(1.0, 0.94, 0.78), rgba(0.94, 0.74, 0.44), rgba(0.70, 0.48, 0.22)],
            barColors: [rgba(1.0, 0.96, 0.84), rgba(1.0, 0.74, 0.56), rgba(0.86, 0.54, 0.34)],
            barGlow: rgba(1.0, 0.64, 0.46, 0.30),
            rimColor: rgba(1.0, 0.95, 0.82, 0.65)
        )

    default:
        break
    }

    // Top studio glass reflection arc across upper edge of squircle
    let topGlaze = CGGradient(colorsSpace: cs, colors: [
        rgba(1, 1, 1, style == "minimal_porcelain" ? 0.35 : 0.16),
        rgba(1, 1, 1, 0.0),
    ] as CFArray, locations: [0, 1])!
    ctx.drawLinearGradient(topGlaze, start: CGPoint(x: 512, y: 928), end: CGPoint(x: 512, y: 690), options: [])

    // Crisp Apple glass inner specular border
    ctx.addPath(CGPath(roundedRect: cardRect.insetBy(dx: 2, dy: 2), cornerWidth: cardRadius - 2, cornerHeight: cardRadius - 2, transform: nil))
    ctx.setStrokeColor(style == "minimal_porcelain" ? rgba(0, 0, 0, 0.08) : rgba(1, 1, 1, 0.24))
    ctx.setLineWidth(3.2)
    ctx.strokePath()

    ctx.restoreGState()
    NSGraphicsContext.restoreGraphicsState()
    return rep
}

func downscale(_ src: NSBitmapImageRep, to size: Int) -> NSBitmapImageRep {
    if size == src.pixelsWide { return src }
    let rep = NSBitmapImageRep(
        bitmapDataPlanes: nil, pixelsWide: size, pixelsHigh: size,
        bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false,
        colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0
    )!
    rep.size = NSSize(width: size, height: size)
    NSGraphicsContext.saveGraphicsState()
    let nsCtx = NSGraphicsContext(bitmapImageRep: rep)!
    NSGraphicsContext.current = nsCtx
    nsCtx.imageInterpolation = .high
    if let cg = src.cgImage {
        nsCtx.cgContext.draw(cg, in: CGRect(x: 0, y: 0, width: size, height: size))
    }
    NSGraphicsContext.restoreGraphicsState()
    return rep
}

let args = CommandLine.arguments
let repoRoot = args.count > 1 ? args[1] : "/Users/fueryang/Code/Lyra"
let fm = FileManager.default
let webIconsDir = "\(repoRoot)/lyra/web/assets/icons"
let macIconsDir = "\(repoRoot)/desktop/macos/icons"
let defaultIconset = "\(repoRoot)/desktop/macos/Lyra.iconset"
let mobileIconPath = "\(repoRoot)/mobile/www/icon.png"

try fm.createDirectory(atPath: webIconsDir, withIntermediateDirectories: true)
try fm.createDirectory(atPath: macIconsDir, withIntermediateDirectories: true)
try? fm.removeItem(atPath: defaultIconset)
try fm.createDirectory(atPath: defaultIconset, withIntermediateDirectories: true)

let styles = [
    "mac_classic", "minimal_porcelain", "liquid_glass", "walnut_hifi", "midnight_indigo",
    "luxury_gold", "imperial_black_gold", "platinum_diamond", "emerald_velvet", "crimson_royal",
]

var classicMaster: NSBitmapImageRep? = nil

for st in styles {
    let rep1024 = renderIconAt1024(style: st)
    if st == "mac_classic" { classicMaster = rep1024 }
    if let png = rep1024.representation(using: .png, properties: [:]) {
        try png.write(to: URL(fileURLWithPath: "\(macIconsDir)/\(st).png"))
    }
    let rep256 = downscale(rep1024, to: 256)
    if let png = rep256.representation(using: .png, properties: [:]) {
        try png.write(to: URL(fileURLWithPath: "\(webIconsDir)/\(st).png"))
    }
}

// Sync flagship icon to mobile app (512x512 crisp PNG)
if let master = classicMaster {
    let mob512 = downscale(master, to: 512)
    if let png = mob512.representation(using: .png, properties: [:]) {
        try png.write(to: URL(fileURLWithPath: mobileIconPath))
    }
    let specs: [(String, Int)] = [
        ("icon_16x16.png", 16), ("icon_16x16@2x.png", 32),
        ("icon_32x32.png", 32), ("icon_32x32@2x.png", 64),
        ("icon_128x128.png", 128), ("icon_128x128@2x.png", 256),
        ("icon_256x256.png", 256), ("icon_256x256@2x.png", 512),
        ("icon_512x512.png", 512), ("icon_512x512@2x.png", 1024),
    ]
    for (name, px) in specs {
        let rep = downscale(master, to: px)
        if let png = rep.representation(using: .png, properties: [:]) {
            try png.write(to: URL(fileURLWithPath: "\(defaultIconset)/\(name)"))
        }
    }
}
print("ALL_10_FLAGSHIP_LYRA_ICONS_GENERATED")
