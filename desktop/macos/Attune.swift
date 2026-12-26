import UniformTypeIdentifiers
import ImageIO
import Cocoa
import WebKit
import MediaPlayer
import Darwin

// ============================================================================
// Attune (知音) — Native macOS Desktop Music Client
// Author: Fuer Yang (https://github.com/FuerYang0624/Attune)
// License: MIT
//
// Highlights:
//   - Genuine macOS NSVisualEffectView on full-height Sidebar (.sidebar) & Mini Player
//   - Live-switchable app icons (Dock and Finder)
//   - Three Native Modes: Full Window · Floating Mini Player (⌘⇧M) · Pure Cinema Immersive
//   - macOS Hardware Media Keys & Control Center Now Playing with Artwork
//   - Pro Borderless Desktop Lyrics Studio:
//       * 4 Layouts: Horizontal Single / Double + Vertical Single / Double
//       * Adjustable Line/Column Spacing (2–28pt) & Secondary Line Relative Scale (50–100%)
//       * 30fps Karaoke sweep (horizontal L->R AND vertical T->B!)
//       * 4 Font Families (System/Serif/Rounded/Kaiti), Weight, Alignment, Size
//       * 8 Color Palettes (incl. Follow Cover!), 3 Stroke Levels, Opacity, Auto-Fade
//       * Tiny 26x26 pure circular lock icon on hover when locked (zero text!)
// ============================================================================

private let kDefaultRepoRoot = NSString(string: "~/Code/Attune").expandingTildeInPath
private let kUserDataDir     = NSString(string: "~/.attune").expandingTildeInPath
private let kDefaultPort     = 5050
private let kDefaultAppIconId = "attune_moon_ru"
private let kSidebarWidth: CGFloat = 212
private let kPlayerHeight: CGFloat = 72

// Verify the container and ImageIO decoder independently. Always save original bytes.
private enum WallpaperFormat: String {
    case jpeg = "jpg", png

    var contentType: UTType { self == .png ? .png : .jpeg }
    func accepts(_ suffix: String) -> Bool {
        suffix.lowercased() == rawValue || (self == .jpeg && suffix.lowercased() == "jpeg")
    }

    init?(data: Data) {
        guard data.count <= 12 * 1024 * 1024 else { return nil }
        if data.starts(with: [0xff, 0xd8, 0xff]), data.suffix(2).elementsEqual([0xff, 0xd9]) {
            self = .jpeg
        } else if data.starts(with: [0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10]),
                  data.suffix(12).elementsEqual([0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]) {
            self = .png
        } else { return nil }
        guard let source = CGImageSourceCreateWithData(data as CFData, nil),
              let type = CGImageSourceGetType(source), type as String == contentType.identifier,
              let properties = CGImageSourceCopyPropertiesAtIndex(source, 0, nil) as? [String: Any],
              let width = properties[kCGImagePropertyPixelWidth as String] as? Int,
              let height = properties[kCGImagePropertyPixelHeight as String] as? Int,
              min(width, height) >= 1080, max(width, height) >= 1920,
              width <= 40_000_000 / height else { return nil }
        let options = [kCGImageSourceCreateThumbnailFromImageAlways: true,
                       kCGImageSourceThumbnailMaxPixelSize: 96] as CFDictionary
        guard CGImageSourceCreateThumbnailAtIndex(source, 0, options) != nil,
              CGImageSourceGetStatusAtIndex(source, 0) == .statusComplete else { return nil }
    }
}

private enum PrefKey {
    static let lyricsVisible  = "AttuneDesktopLyricsVisible"
    static let lyricsLocked   = "AttuneDesktopLyricsLocked"
    static let lyricsOriginX  = "AttuneDesktopLyricsOriginX"
    static let lyricsOriginY  = "AttuneDesktopLyricsOriginY"
    static let lyricsHasPos   = "AttuneDesktopLyricsHasCustomOrigin"
    static let lyricsPosV2    = "AttuneDesktopLyricsPosRaisedV2"
    static let lyricsLayout   = "AttuneDesktopLyricsLayout"      // h_double | h_single | v_single | v_double
    static let lyricsSpacing  = "AttuneDesktopLyricsLineSpacing" // 2..28 pt
    static let lyricsSubScale = "AttuneDesktopLyricsSubScale"    // 0.50..1.00
    static let lyricsFontFam  = "AttuneDesktopLyricsFontFamily"  // system | serif | rounded | kaiti
    static let lyricsWeight   = "AttuneDesktopLyricsFontWeight"  // regular | medium | bold
    static let lyricsAlign    = "AttuneDesktopLyricsAlign"       // center | left | right
    static let lyricsStroke   = "AttuneDesktopLyricsStroke"      // soft | medium | strong
    static let lyricsColor    = "AttuneDesktopLyricsColor"
    static let lyricsKaraoke  = "AttuneDesktopLyricsKaraoke"
    static let lyricsFontSize = "AttuneDesktopLyricsFontSize"
    static let lyricsOpacity  = "AttuneDesktopLyricsOpacity"
    static let lyricsAutoFade = "AttuneDesktopLyricsAutoFade"
    static let appIconId      = "AttuneAppIconId"
    static let windowFrame    = "AttuneMainWindowFrame"
    static let miniOriginX    = "AttuneMiniOriginX"
    static let miniOriginY    = "AttuneMiniOriginY"
    static let miniHasPos     = "AttuneMiniHasCustomOrigin"
    static let lastTheme      = "AttuneLastTheme"

    static func migrateLegacyDefaultsIfNeeded() {
        let ud = UserDefaults.standard
        guard !ud.bool(forKey: "AttunePrefsMigratedV30") else { return }
        ud.set(true, forKey: "AttunePrefsMigratedV30")
        let pairs: [(String, String)] = [
            ("LyraDesktopLyricsVisible", lyricsVisible),
            ("LyraDesktopLyricsLocked", lyricsLocked),
            ("LyraDesktopLyricsOriginX", lyricsOriginX),
            ("LyraDesktopLyricsOriginY", lyricsOriginY),
            ("LyraDesktopLyricsHasCustomOrigin", lyricsHasPos),
            ("LyraDesktopLyricsPosRaisedV2", lyricsPosV2),
            ("LyraDesktopLyricsLayout", lyricsLayout),
            ("LyraDesktopLyricsLineSpacing", lyricsSpacing),
            ("LyraDesktopLyricsSubScale", lyricsSubScale),
            ("LyraDesktopLyricsFontFamily", lyricsFontFam),
            ("LyraDesktopLyricsFontWeight", lyricsWeight),
            ("LyraDesktopLyricsAlign", lyricsAlign),
            ("LyraDesktopLyricsStroke", lyricsStroke),
            ("LyraDesktopLyricsColor", lyricsColor),
            ("LyraDesktopLyricsKaraoke", lyricsKaraoke),
            ("LyraDesktopLyricsFontSize", lyricsFontSize),
            ("LyraDesktopLyricsOpacity", lyricsOpacity),
            ("LyraDesktopLyricsAutoFade", lyricsAutoFade),
            ("LyraAppIconId", appIconId),
            ("LyraMiniOriginX", miniOriginX),
            ("LyraMiniOriginY", miniOriginY),
            ("LyraMiniHasCustomOrigin", miniHasPos),
            ("LyraLastTheme", lastTheme),
        ]
        for (oldKey, newKey) in pairs {
            if ud.object(forKey: newKey) == nil, let val = ud.object(forKey: oldKey) {
                ud.set(val, forKey: newKey)
            }
        }
    }
}

private func normalizeLyricLayout(_ raw: String) -> String {
    switch raw {
    case "double", "h_double":   return "h_double"
    case "single", "h_single":   return "h_single"
    case "v_single":             return "v_single"
    case "vertical", "v_double": return "v_double"
    default:                     return "h_double"
    }
}

private func isVerticalLyricLayout(_ mode: String) -> Bool {
    mode == "v_single" || mode == "v_double"
}

struct LyricPalette {
    let id: String
    let name: String
    let startColor: NSColor
    let endColor: NSColor
    let unsungColor: NSColor
    let subColor: NSColor
    let previewDot: NSColor
}

private let kStaticLyricPalettes: [LyricPalette] = [
    LyricPalette(
        id: "cover", name: "跟随封面",
        startColor: NSColor(calibratedRed: 0.42, green: 0.78, blue: 1.00, alpha: 1.0),
        endColor:   NSColor(calibratedRed: 0.34, green: 0.90, blue: 0.94, alpha: 1.0),
        unsungColor: NSColor(calibratedWhite: 0.99, alpha: 0.94),
        subColor:    NSColor(calibratedWhite: 0.96, alpha: 0.84),
        previewDot:  NSColor(calibratedRed: 0.56, green: 0.72, blue: 1.00, alpha: 1.0)
    ),
    LyricPalette(
        id: "ice", name: "冰蓝极光",
        startColor: NSColor(calibratedRed: 0.36, green: 0.72, blue: 1.00, alpha: 1.0),
        endColor:   NSColor(calibratedRed: 0.24, green: 0.90, blue: 0.98, alpha: 1.0),
        unsungColor: NSColor(calibratedWhite: 0.99, alpha: 0.94),
        subColor:    NSColor(calibratedWhite: 0.96, alpha: 0.84),
        previewDot:  NSColor(calibratedRed: 0.34, green: 0.76, blue: 1.00, alpha: 1.0)
    ),
    LyricPalette(
        id: "gold", name: "琥珀鎏金",
        startColor: NSColor(calibratedRed: 1.00, green: 0.89, blue: 0.48, alpha: 1.0),
        endColor:   NSColor(calibratedRed: 0.99, green: 0.67, blue: 0.24, alpha: 1.0),
        unsungColor: NSColor(calibratedWhite: 0.99, alpha: 0.94),
        subColor:    NSColor(calibratedRed: 1.00, green: 0.96, blue: 0.88, alpha: 0.84),
        previewDot:  NSColor(calibratedRed: 0.99, green: 0.76, blue: 0.32, alpha: 1.0)
    ),
    LyricPalette(
        id: "mint", name: "青岚薄荷",
        startColor: NSColor(calibratedRed: 0.45, green: 0.94, blue: 0.76, alpha: 1.0),
        endColor:   NSColor(calibratedRed: 0.20, green: 0.85, blue: 0.76, alpha: 1.0),
        unsungColor: NSColor(calibratedWhite: 0.99, alpha: 0.94),
        subColor:    NSColor(calibratedRed: 0.92, green: 0.99, blue: 0.96, alpha: 0.84),
        previewDot:  NSColor(calibratedRed: 0.30, green: 0.88, blue: 0.75, alpha: 1.0)
    ),
    LyricPalette(
        id: "emerald", name: "经典翠绿",
        startColor: NSColor(calibratedRed: 0.42, green: 0.92, blue: 0.50, alpha: 1.0),
        endColor:   NSColor(calibratedRed: 0.16, green: 0.79, blue: 0.42, alpha: 1.0),
        unsungColor: NSColor(calibratedWhite: 0.99, alpha: 0.94),
        subColor:    NSColor(calibratedWhite: 0.95, alpha: 0.84),
        previewDot:  NSColor(calibratedRed: 0.26, green: 0.84, blue: 0.46, alpha: 1.0)
    ),
    LyricPalette(
        id: "sakura", name: "绯樱珊瑚",
        startColor: NSColor(calibratedRed: 1.00, green: 0.68, blue: 0.76, alpha: 1.0),
        endColor:   NSColor(calibratedRed: 0.96, green: 0.45, blue: 0.60, alpha: 1.0),
        unsungColor: NSColor(calibratedWhite: 0.99, alpha: 0.94),
        subColor:    NSColor(calibratedRed: 1.00, green: 0.94, blue: 0.96, alpha: 0.84),
        previewDot:  NSColor(calibratedRed: 0.98, green: 0.54, blue: 0.67, alpha: 1.0)
    ),
    LyricPalette(
        id: "violet", name: "星尘紫韵",
        startColor: NSColor(calibratedRed: 0.76, green: 0.66, blue: 1.00, alpha: 1.0),
        endColor:   NSColor(calibratedRed: 0.56, green: 0.48, blue: 0.98, alpha: 1.0),
        unsungColor: NSColor(calibratedWhite: 0.99, alpha: 0.94),
        subColor:    NSColor(calibratedRed: 0.95, green: 0.93, blue: 1.00, alpha: 0.84),
        previewDot:  NSColor(calibratedRed: 0.66, green: 0.56, blue: 0.99, alpha: 1.0)
    ),
    LyricPalette(
        id: "pure", name: "纯净素白",
        startColor: NSColor(calibratedWhite: 1.0, alpha: 1.0),
        endColor:   NSColor(calibratedRed: 0.92, green: 0.96, blue: 1.0, alpha: 1.0),
        unsungColor: NSColor(calibratedWhite: 0.92, alpha: 0.86),
        subColor:    NSColor(calibratedWhite: 0.94, alpha: 0.80),
        previewDot:  NSColor(calibratedWhite: 0.95, alpha: 1.0)
    ),
]

private func makeCoverDerivedPalette(r: CGFloat, g: CGFloat, b: CGFloat) -> LyricPalette {
    let raw = NSColor(calibratedRed: r, green: g, blue: b, alpha: 1.0)
    var h: CGFloat = 0.58, s: CGFloat = 0.55, br: CGFloat = 0.95, a: CGFloat = 1.0
    raw.usingColorSpace(.sRGB)?.getHue(&h, saturation: &s, brightness: &br, alpha: &a)
    let vividS = min(0.76, max(0.34, s * 1.15))
    let start = NSColor(calibratedHue: h, saturation: vividS, brightness: 0.98, alpha: 1.0)
    let endHue = (h + 0.055).truncatingRemainder(dividingBy: 1.0)
    let end = NSColor(calibratedHue: endHue, saturation: min(0.84, vividS + 0.10), brightness: 0.92, alpha: 1.0)
    return LyricPalette(
        id: "cover", name: "跟随封面",
        startColor: start, endColor: end,
        unsungColor: NSColor(calibratedWhite: 0.99, alpha: 0.94),
        subColor: NSColor(calibratedWhite: 0.96, alpha: 0.84),
        previewDot: start
    )
}

// MARK: - Native Titlebar Drag Region

@MainActor
final class TitlebarDragView: NSView {
    // Coordinates here are in window points, measured from the upper left.
    // An event outside the published areas must reach WebKit unchanged.
    var regions: [NSRect] = []
    override func hitTest(_ point: NSPoint) -> NSView? {
        guard let parent = superview else { return nil }
        let topPoint = NSPoint(x: point.x, y: parent.isFlipped ? point.y : parent.bounds.maxY - point.y)
        guard regions.contains(where: { $0.contains(topPoint) }) else { return nil }
        return super.hitTest(point)
    }

    override func mouseDown(with event: NSEvent) {
        if event.clickCount == 2 { window?.zoom(nil); return }
        window?.performDrag(with: event)
    }
}

// MARK: - Pro Borderless Karaoke Lyric Canvas (Horizontal 1/2-Line + Vertical Poetic!)

@MainActor
final class KaraokeLyricCanvasView: NSView {
    var mainText: String = "Attune · 知音" { didSet { needsDisplay = true } }
    var subText: String = "选择一首歌开始播放" { didSet { needsDisplay = true } }
    var palette: LyricPalette = kStaticLyricPalettes[0] { didSet { needsDisplay = true } }
    var layoutMode: String = "h_double" { didSet { needsDisplay = true } }    // h_double | h_single | v_single | v_double
    var lineSpacing: CGFloat = 10 { didSet { needsDisplay = true } }          // 0..64 pt
    var subScale: CGFloat = 0.62 { didSet { needsDisplay = true } }           // 0.50..1.00
    var fontFamily: String = "system" { didSet { needsDisplay = true } }      // system | serif | rounded | kaiti
    var fontWeight: String = "bold" { didSet { needsDisplay = true } }        // regular | medium | bold
    var textAlign: String = "center" { didSet { needsDisplay = true } }       // center | left | right
    var strokeLevel: String = "medium" { didSet { needsDisplay = true } }     // soft | medium | strong
    var fontSize: CGFloat = 28 { didSet { needsDisplay = true } }
    var karaokeEnabled: Bool = true { didSet { needsDisplay = true } }
    var progress: CGFloat = 1.0 { didSet { needsDisplay = true } }

    override var isOpaque: Bool { false }

    private func resolveFont(size: CGFloat, isSub: Bool) -> NSFont {
        let weight: NSFont.Weight
        if isSub {
            weight = .medium
        } else {
            switch fontWeight {
            case "regular": weight = .regular
            case "medium":  weight = .semibold
            default:        weight = .bold
            }
        }
        switch fontFamily {
        case "serif":
            let name = (weight == .bold || weight == .semibold) ? "Songti SC Bold" : "Songti SC Regular"
            if let f = NSFont(name: name, size: size) ?? NSFont(name: "STSongti-SC-Bold", size: size) { return f }
            let desc = NSFont.systemFont(ofSize: size, weight: weight).fontDescriptor.withDesign(.serif)
            return desc.flatMap { NSFont(descriptor: $0, size: size) } ?? NSFont.systemFont(ofSize: size, weight: weight)
        case "kaiti":
            if let f = NSFont(name: "STKaitiSC-Bold", size: size) ?? NSFont(name: "Kaiti SC Bold", size: size) ?? NSFont(name: "STKaiti", size: size) { return f }
            return NSFont.systemFont(ofSize: size, weight: weight)
        case "rounded":
            let desc = NSFont.systemFont(ofSize: size, weight: weight).fontDescriptor.withDesign(.rounded)
            return desc.flatMap { NSFont(descriptor: $0, size: size) } ?? NSFont.systemFont(ofSize: size, weight: weight)
        default:
            return NSFont.systemFont(ofSize: size, weight: weight)
        }
    }

    private func strokeMetrics(isPrimary: Bool) -> (strokeW: CGFloat, strokeAlpha: CGFloat, blur: CGFloat, shadowAlpha: CGFloat) {
        switch strokeLevel {
        case "soft":
            return (isPrimary ? -2.2 : -1.8, 0.42, isPrimary ? 10.0 : 7.0, 0.72)
        case "strong":
            return (isPrimary ? -7.8 : -6.2, 0.90, isPrimary ? 10.0 : 7.5, 0.85)
        default: // medium
            return (isPrimary ? -5.0 : -4.0, 0.74, isPrimary ? 8.5 : 6.2, 0.72)
        }
    }

    override func draw(_ dirtyRect: NSRect) {
        NSColor.clear.setFill()
        dirtyRect.fill()
        guard let ctx = NSGraphicsContext.current?.cgContext else { return }

        if isVerticalLyricLayout(layoutMode) {
            drawVerticalLyrics(ctx: ctx, showSecondColumn: layoutMode == "v_double")
            return
        }

        let mainFont = resolveFont(size: fontSize, isSub: false)
        let clampedScale = min(1.0, max(0.50, subScale))
        let subFontSize = max(12.0, round(fontSize * clampedScale))
        let subFont = resolveFont(size: subFontSize, isSub: clampedScale < 0.94)

        let showSub = (layoutMode == "h_double") && !subText.isEmpty
        let mainH = ceil(mainFont.ascender - mainFont.descender) + 6
        let subH = ceil(subFont.ascender - subFont.descender) + 6
        let availTop = bounds.height - 34
        let availBottom: CGFloat = 8
        let availH = max(44, availTop - availBottom)

        if showSub {
            let totalH = mainH + lineSpacing + subH
            let subY = availBottom + max(0, (availH - totalH) * 0.45)
            let mainY = subY + subH + lineSpacing
            drawHorizontalLine(ctx: ctx, text: mainText, font: mainFont, y: mainY, maxWidth: bounds.width - 40, useKaraoke: karaokeEnabled, fillProgress: progress, isPrimary: true)
            drawHorizontalLine(ctx: ctx, text: subText, font: subFont, y: subY, maxWidth: bounds.width - 48, useKaraoke: false, fillProgress: 0, isPrimary: false)
        } else {
            let mainY = availBottom + max(0, (availH - mainH) * 0.48)
            drawHorizontalLine(ctx: ctx, text: mainText, font: mainFont, y: mainY, maxWidth: bounds.width - 40, useKaraoke: karaokeEnabled, fillProgress: progress, isPrimary: true)
        }
    }

    private func drawHorizontalLine(
        ctx: CGContext, text: String, font: NSFont, y: CGFloat,
        maxWidth: CGFloat, useKaraoke: Bool, fillProgress: CGFloat, isPrimary: Bool
    ) {
        let paragraph = NSMutableParagraphStyle()
        switch textAlign {
        case "left":  paragraph.alignment = .left
        case "right": paragraph.alignment = .right
        default:      paragraph.alignment = .center
        }
        paragraph.lineBreakMode = .byTruncatingTail

        let measured = (text as NSString).size(withAttributes: [.font: font, .paragraphStyle: paragraph])
        let drawWidth = min(ceil(measured.width) + 12, maxWidth)
        let drawHeight = ceil(measured.height) + 6

        let drawX: CGFloat
        switch textAlign {
        case "left":  drawX = 20
        case "right": drawX = bounds.width - drawWidth - 20
        default:      drawX = floor((bounds.width - drawWidth) / 2.0)
        }
        let drawRect = NSRect(x: drawX, y: floor(y), width: drawWidth, height: drawHeight)
        let m = strokeMetrics(isPrimary: isPrimary)

        // Pass 1: Crisp outline + soft shadow
        ctx.saveGState()
        let shadow = NSShadow()
        shadow.shadowColor = NSColor.black.withAlphaComponent(m.shadowAlpha)
        shadow.shadowOffset = NSSize(width: 0, height: -1.5)
        shadow.shadowBlurRadius = m.blur
        let haloAttrs: [NSAttributedString.Key: Any] = [
            .font: font, .paragraphStyle: paragraph,
            .foregroundColor: NSColor.black.withAlphaComponent(m.strokeAlpha),
            .strokeColor: NSColor.black.withAlphaComponent(m.strokeAlpha),
            .strokeWidth: m.strokeW, .shadow: shadow,
        ]
        (text as NSString).draw(in: drawRect, withAttributes: haloAttrs)
        ctx.restoreGState()

        // Pass 2: Base fill
        let baseFill: NSColor = !isPrimary ? palette.subColor : (useKaraoke ? palette.unsungColor : palette.startColor)
        (text as NSString).draw(in: drawRect, withAttributes: [.font: font, .paragraphStyle: paragraph, .foregroundColor: baseFill])

        // Pass 3: Horizontal Karaoke L->R gradient sweep
        let clampedP = min(1.0, max(0.0, fillProgress))
        if isPrimary && (useKaraoke ? clampedP > 0.005 : true) {
            let sweepW = useKaraoke ? (drawRect.width * clampedP) : drawRect.width
            let clipRect = NSRect(x: drawRect.minX, y: drawRect.minY - 4, width: sweepW, height: drawRect.height + 8)
            ctx.saveGState()
            ctx.clip(to: clipRect)
            ctx.beginTransparencyLayer(auxiliaryInfo: nil)
            (text as NSString).draw(in: drawRect, withAttributes: [.font: font, .paragraphStyle: paragraph, .foregroundColor: NSColor.white])
            ctx.setBlendMode(.sourceIn)
            let cs = CGColorSpaceCreateDeviceRGB()
            if let grad = CGGradient(colorsSpace: cs, colors: [palette.startColor.cgColor, palette.endColor.cgColor] as CFArray, locations: [0, 1]) {
                ctx.drawLinearGradient(grad, start: CGPoint(x: drawRect.minX, y: drawRect.midY), end: CGPoint(x: drawRect.maxX, y: drawRect.midY), options: [.drawsBeforeStartLocation, .drawsAfterEndLocation])
            }
            ctx.endTransparencyLayer()
            ctx.restoreGState()
        }
    }

    private func drawVerticalLyrics(ctx: CGContext, showSecondColumn: Bool) {
        // Classic poetic vertical column rendering (top -> bottom) supporting v_single & v_double!
        let vFontSize = min(34, max(18, fontSize * 0.88))
        let clampedScale = min(1.0, max(0.50, subScale))
        let subVSize = max(12, round(vFontSize * clampedScale))
        let mainFont = resolveFont(size: vFontSize, isSub: false)
        let subFont = resolveFont(size: subVSize, isSub: clampedScale < 0.94)
        let chars = Array(mainText.prefix(22))
        guard !chars.isEmpty else { return }

        let topPad: CGFloat = 44
        let availH = bounds.height - topPad - 18
        let stepY = min(vFontSize * 1.16, availH / CGFloat(max(1, chars.count)))
        let totalH = stepY * CGFloat(chars.count)
        let startY = bounds.height - topPad - (availH - totalH) * 0.35 - stepY

        let hasSub = showSecondColumn && !subText.isEmpty
        let mainColW = vFontSize * 1.24
        let subColW = subVSize * 1.24
        let colGap = max(4, lineSpacing)
        let mainCenterX: CGFloat
        let subCenterX: CGFloat
        if hasSub {
            let totalW = subColW + colGap + mainColW
            let leftEdge = (bounds.width - totalW) / 2.0
            subCenterX = leftEdge + subColW * 0.5
            mainCenterX = leftEdge + subColW + colGap + mainColW * 0.5
        } else {
            subCenterX = bounds.width * 0.28
            mainCenterX = bounds.width * 0.50
        }
        let colRect = NSRect(x: mainCenterX - vFontSize * 0.72, y: startY - totalH + stepY, width: vFontSize * 1.44, height: totalH + 8)

        let paragraph = NSMutableParagraphStyle()
        paragraph.alignment = .center
        let m = strokeMetrics(isPrimary: true)

        func drawVerticalChars(attrs: [NSAttributedString.Key: Any]) {
            for (idx, ch) in chars.enumerated() {
                let s = String(ch)
                let cy = startY - CGFloat(idx) * stepY
                let r = NSRect(x: mainCenterX - vFontSize * 0.7, y: cy, width: vFontSize * 1.4, height: stepY + 4)
                (s as NSString).draw(in: r, withAttributes: attrs)
            }
        }

        // Pass 1: Halo + shadow
        ctx.saveGState()
        let shadow = NSShadow()
        shadow.shadowColor = NSColor.black.withAlphaComponent(m.shadowAlpha)
        shadow.shadowOffset = NSSize(width: 0, height: -1.5)
        shadow.shadowBlurRadius = m.blur
        drawVerticalChars(attrs: [
            .font: mainFont, .paragraphStyle: paragraph,
            .foregroundColor: NSColor.black.withAlphaComponent(m.strokeAlpha),
            .strokeColor: NSColor.black.withAlphaComponent(m.strokeAlpha),
            .strokeWidth: m.strokeW, .shadow: shadow,
        ])
        ctx.restoreGState()

        // Pass 2: Base fill
        let baseFill = karaokeEnabled ? palette.unsungColor : palette.startColor
        drawVerticalChars(attrs: [.font: mainFont, .paragraphStyle: paragraph, .foregroundColor: baseFill])

        // Pass 3: Vertical Top-to-Bottom Karaoke Sweep
        let clampedP = min(1.0, max(0.0, progress))
        if karaokeEnabled ? clampedP > 0.005 : true {
            let sweepH = karaokeEnabled ? (colRect.height * clampedP) : colRect.height
            let clipRect = NSRect(x: colRect.minX - 6, y: colRect.maxY - sweepH, width: colRect.width + 12, height: sweepH + 6)
            ctx.saveGState()
            ctx.clip(to: clipRect)
            ctx.beginTransparencyLayer(auxiliaryInfo: nil)
            drawVerticalChars(attrs: [.font: mainFont, .paragraphStyle: paragraph, .foregroundColor: NSColor.white])
            ctx.setBlendMode(.sourceIn)
            let cs = CGColorSpaceCreateDeviceRGB()
            if let grad = CGGradient(colorsSpace: cs, colors: [palette.startColor.cgColor, palette.endColor.cgColor] as CFArray, locations: [0, 1]) {
                ctx.drawLinearGradient(grad, start: CGPoint(x: mainCenterX, y: colRect.maxY), end: CGPoint(x: mainCenterX, y: colRect.minY), options: [.drawsBeforeStartLocation, .drawsAfterEndLocation])
            }
            ctx.endTransparencyLayer()
            ctx.restoreGState()
        }

        // Secondary vertical column on the left side (v_double)
        if hasSub {
            let subChars = Array(subText.prefix(24))
            let subStep = min(subFont.pointSize * 1.18, availH / CGFloat(max(1, subChars.count)))
            let sm = strokeMetrics(isPrimary: false)
            let subShadow = NSShadow()
            subShadow.shadowColor = NSColor.black.withAlphaComponent(sm.shadowAlpha)
            subShadow.shadowOffset = NSSize(width: 0, height: -1)
            subShadow.shadowBlurRadius = sm.blur
            for (idx, ch) in subChars.enumerated() {
                let s = String(ch)
                let cy = startY - CGFloat(idx) * subStep
                let r = NSRect(x: subCenterX - subFont.pointSize * 0.72, y: cy, width: subFont.pointSize * 1.44, height: subStep + 4)
                (s as NSString).draw(in: r, withAttributes: [
                    .font: subFont, .paragraphStyle: paragraph,
                    .foregroundColor: NSColor.black.withAlphaComponent(sm.strokeAlpha),
                    .strokeColor: NSColor.black.withAlphaComponent(sm.strokeAlpha),
                    .strokeWidth: sm.strokeW, .shadow: subShadow,
                ])
                (s as NSString).draw(in: r, withAttributes: [
                    .font: subFont, .paragraphStyle: paragraph, .foregroundColor: palette.subColor,
                ])
            }
        }
    }
}

// MARK: - Tiny Pure-Icon Floating Unlock Lock (26x26 Circle, ZERO Text!)

@MainActor
final class DesktopUnlockChipPanel: NSPanel {
    var onUnlock: (() -> Void)?
    private let bg = NSVisualEffectView()
    private let btn = NSButton()

    init() {
        super.init(
            contentRect: NSRect(x: 0, y: 0, width: 26, height: 26),
            styleMask: [.borderless, .nonactivatingPanel],
            backing: .buffered,
            defer: false
        )
        isFloatingPanel = true
        level = .floating
        collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .stationary]
        isOpaque = false
        backgroundColor = .clear
        hasShadow = true
        hidesOnDeactivate = false
        isReleasedWhenClosed = false
        alphaValue = 0

        bg.frame = NSRect(x: 0, y: 0, width: 26, height: 26)
        bg.autoresizingMask = [.width, .height]
        bg.material = .hudWindow
        bg.blendingMode = .behindWindow
        bg.state = .active
        bg.appearance = NSAppearance(named: .darkAqua)
        bg.wantsLayer = true
        bg.layer?.cornerRadius = 13
        bg.layer?.masksToBounds = true
        bg.layer?.borderWidth = 0.9
        bg.layer?.borderColor = NSColor.white.withAlphaComponent(0.24).cgColor
        contentView = bg

        btn.frame = bg.bounds
        btn.autoresizingMask = [.width, .height]
        btn.isBordered = false
        btn.bezelStyle = .regularSquare
        btn.title = ""
        btn.image = NSImage(systemSymbolName: "lock.open.fill", accessibilityDescription: "解锁桌面歌词")?
            .withSymbolConfiguration(NSImage.SymbolConfiguration(pointSize: 11.5, weight: .semibold))
        btn.imagePosition = .imageOnly
        btn.contentTintColor = .white
        btn.toolTip = "点击解锁桌面歌词"
        btn.target = self
        btn.action = #selector(handleUnlock)
        bg.addSubview(btn)
    }

    override var canBecomeKey: Bool { false }
    override var canBecomeMain: Bool { false }

    func showNear(_ lyricsFrame: NSRect) {
        // Sit cleanly at top-center just above the text with zero overlap!
        let origin = NSPoint(
            x: round(lyricsFrame.midX - frame.width / 2),
            y: round(lyricsFrame.maxY - 22)
        )
        setFrameOrigin(origin)
        if !isVisible {
            alphaValue = 0
            orderFrontRegardless()
        }
        NSAnimationContext.runAnimationGroup { ctx in
            ctx.duration = 0.14
            animator().alphaValue = 0.95
        }
    }

    func hideSmoothly() {
        guard isVisible else { return }
        NSAnimationContext.runAnimationGroup({ ctx in
            ctx.duration = 0.16
            animator().alphaValue = 0.0
        }, completionHandler: { [weak self] in
            Task { @MainActor in
                if let s = self, s.alphaValue < 0.05 { s.orderOut(nil) }
            }
        })
    }

    @objc private func handleUnlock() {
        hideSmoothly()
        onUnlock?()
    }
}

// MARK: - Pro Borderless Desktop Lyrics Panel

@MainActor
final class DesktopLyricsPanel: NSPanel {
    var onAction: ((String) -> Void)?
    var onStateChanged: (() -> Void)?

    private let rootView = NSView()
    private let hoverBackdrop = NSVisualEffectView()
    private let canvasView = KaraokeLyricCanvasView()
    private let toolbarPill = NSVisualEffectView()
    private let controlsStack = NSStackView()
    private let playPauseBtn = NSButton()
    private let layoutBtn = NSButton()
    private let colorDotBtn = NSButton()
    private let karaokeBtn = NSButton()
    private let settingsBtn = NSButton()
    private let lockBtn = NSButton()
    private let hideBtn = NSButton()
    private let unlockChip = DesktopUnlockChipPanel()

    private var dragStartScreenPoint: NSPoint?
    private var dragStartOrigin: NSPoint?
    private var trackingArea: NSTrackingArea?
    private var isHovered: Bool = false

    private(set) var isLocked: Bool = false
    private(set) var layoutMode: String = "h_double"
    private(set) var lineSpacing: CGFloat = 10
    private(set) var subScale: CGFloat = 0.62
    private(set) var fontFamily: String = "system"
    private(set) var fontWeight: String = "bold"
    private(set) var textAlign: String = "center"
    private(set) var strokeLevel: String = "medium"
    private(set) var colorId: String = "cover"
    private(set) var karaokeEnabled: Bool = true
    private(set) var lyricFontSize: CGFloat = 28
    private(set) var lyricOpacity: CGFloat = 1.0
    private(set) var autoFadeOnPause: Bool = true

    private var coverPalette: LyricPalette = kStaticLyricPalettes[0]
    private var isPlaying: Bool = false
    private var hasEverPlayed: Bool = false
    private var lineStart: Double = 0
    private var lineEnd: Double = 4
    private var anchorAudioTime: Double = 0
    private var anchorWallTime: Date = Date()
    private var playbackRate: Double = 1.0
    private var karaokeTimer: Timer?
    private var pauseFadeTimer: Timer?
    private var unlockWatchTimer: Timer?
    private var lockedHoverTicks: Int = 0

    init() {
        let initialRect = NSRect(x: 0, y: 0, width: 780, height: 114)
        super.init(
            contentRect: initialRect,
            styleMask: [.borderless, .nonactivatingPanel],
            backing: .buffered,
            defer: false
        )

        isFloatingPanel = true
        level = .floating
        collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .stationary]
        isOpaque = false
        backgroundColor = .clear
        hasShadow = false
        hidesOnDeactivate = false
        isReleasedWhenClosed = false
        isMovableByWindowBackground = false

        loadSavedPrefs()
        setupUI()
        applyLayoutFrameSize(animated: false)
        restoreSavedPosition()

        unlockChip.onUnlock = { [weak self] in
            self?.setLocked(false)
            self?.onStateChanged?()
        }
    }

    override var canBecomeKey: Bool { false }
    override var canBecomeMain: Bool { false }

    private func loadSavedPrefs() {
        let ud = UserDefaults.standard
        layoutMode = normalizeLyricLayout(ud.string(forKey: PrefKey.lyricsLayout) ?? "h_double")
        let savedSpacing = ud.object(forKey: PrefKey.lyricsSpacing) == nil ? 10.0 : ud.double(forKey: PrefKey.lyricsSpacing)
        lineSpacing = CGFloat(min(64.0, max(0.0, savedSpacing)))
        let savedSub = ud.object(forKey: PrefKey.lyricsSubScale) == nil ? 0.62 : ud.double(forKey: PrefKey.lyricsSubScale)
        subScale = CGFloat(min(1.0, max(0.50, savedSub)))
        fontFamily = ud.string(forKey: PrefKey.lyricsFontFam) ?? "system"
        fontWeight = ud.string(forKey: PrefKey.lyricsWeight) ?? "bold"
        textAlign = ud.string(forKey: PrefKey.lyricsAlign) ?? "center"
        strokeLevel = ud.string(forKey: PrefKey.lyricsStroke) ?? "medium"
        colorId = ud.string(forKey: PrefKey.lyricsColor) ?? "cover"
        karaokeEnabled = ud.object(forKey: PrefKey.lyricsKaraoke) == nil ? true : ud.bool(forKey: PrefKey.lyricsKaraoke)
        let savedSize = ud.double(forKey: PrefKey.lyricsFontSize)
        lyricFontSize = savedSize >= 18 && savedSize <= 44 ? CGFloat(savedSize) : 28
        let savedOp = ud.double(forKey: PrefKey.lyricsOpacity)
        lyricOpacity = savedOp >= 0.40 && savedOp <= 1.0 ? CGFloat(savedOp) : 1.0
        autoFadeOnPause = ud.object(forKey: PrefKey.lyricsAutoFade) == nil ? true : ud.bool(forKey: PrefKey.lyricsAutoFade)
    }

    private func resolvedPalette() -> LyricPalette {
        if colorId == "cover" { return coverPalette }
        return kStaticLyricPalettes.first { $0.id == colorId } ?? kStaticLyricPalettes[1]
    }

    private func setupUI() {
        rootView.frame = NSRect(x: 0, y: 0, width: 780, height: 114)
        rootView.autoresizingMask = [.width, .height]
        contentView = rootView

        hoverBackdrop.frame = rootView.bounds.insetBy(dx: 6, dy: 4)
        hoverBackdrop.autoresizingMask = [.width, .height]
        hoverBackdrop.material = .hudWindow
        hoverBackdrop.blendingMode = .behindWindow
        hoverBackdrop.state = .active
        hoverBackdrop.appearance = NSAppearance(named: .darkAqua)
        hoverBackdrop.wantsLayer = true
        hoverBackdrop.layer?.cornerRadius = 18
        hoverBackdrop.layer?.masksToBounds = true
        hoverBackdrop.layer?.borderWidth = 1.0
        hoverBackdrop.layer?.borderColor = NSColor.white.withAlphaComponent(0.16).cgColor
        hoverBackdrop.alphaValue = 0.0
        rootView.addSubview(hoverBackdrop)

        canvasView.frame = rootView.bounds
        canvasView.autoresizingMask = [.width, .height]
        canvasView.palette = resolvedPalette()
        canvasView.layoutMode = layoutMode
        canvasView.lineSpacing = lineSpacing
        canvasView.subScale = subScale
        canvasView.fontFamily = fontFamily
        canvasView.fontWeight = fontWeight
        canvasView.textAlign = textAlign
        canvasView.strokeLevel = strokeLevel
        canvasView.fontSize = lyricFontSize
        canvasView.karaokeEnabled = karaokeEnabled
        canvasView.progress = 1.0
        rootView.addSubview(canvasView)

        toolbarPill.material = .hudWindow
        toolbarPill.blendingMode = .behindWindow
        toolbarPill.state = .active
        toolbarPill.appearance = NSAppearance(named: .darkAqua)
        toolbarPill.wantsLayer = true
        toolbarPill.layer?.cornerRadius = 13
        toolbarPill.layer?.masksToBounds = true
        toolbarPill.layer?.borderWidth = 0.8
        toolbarPill.layer?.borderColor = NSColor.white.withAlphaComponent(0.18).cgColor
        toolbarPill.translatesAutoresizingMaskIntoConstraints = false
        toolbarPill.alphaValue = 0.0
        rootView.addSubview(toolbarPill)

        let prevBtn   = makeIconBtn("backward.fill", tip: "上一首", action: #selector(handlePrev))
        configureIconBtn(playPauseBtn, symbol: "play.fill", tip: "播放 / 暂停", action: #selector(handlePlayPause))
        let nextBtn   = makeIconBtn("forward.fill", tip: "下一首", action: #selector(handleNext))
        configureIconBtn(layoutBtn, symbol: "rectangle.split.1x2", tip: "切换排布（横/竖 · 单/双行）", action: #selector(handleCycleLayout))
        configureIconBtn(colorDotBtn, symbol: "paintpalette.fill", tip: "切换歌词配色", action: #selector(handleCycleColor))
        let fontDec   = makeTextBtn("A-", tip: "缩小字号", width: 20, action: #selector(handleFontDec))
        let fontInc   = makeTextBtn("A+", tip: "放大字号", width: 20, action: #selector(handleFontInc))
        configureIconBtn(karaokeBtn, symbol: "waveform", tip: "卡拉OK 扫色开关", action: #selector(handleToggleKaraoke))
        configureIconBtn(settingsBtn, symbol: "gearshape.fill", tip: "更多歌词设置（间距 / 比例 / 字体）", action: #selector(handleOpenLyricsSettings))
        configureIconBtn(lockBtn, symbol: "lock.open", tip: "锁定穿透", action: #selector(handleToggleLock))
        configureIconBtn(hideBtn, symbol: "xmark", tip: "隐藏桌面歌词", action: #selector(handleHideLyrics))

        controlsStack.orientation = .horizontal
        controlsStack.spacing = 3
        controlsStack.alignment = .centerY
        controlsStack.translatesAutoresizingMaskIntoConstraints = false
        [
            prevBtn, playPauseBtn, nextBtn, makeSep(),
            layoutBtn, colorDotBtn, fontDec, fontInc, karaokeBtn, settingsBtn, makeSep(),
            lockBtn, hideBtn,
        ].forEach { controlsStack.addArrangedSubview($0) }
        toolbarPill.addSubview(controlsStack)

        NSLayoutConstraint.activate([
            toolbarPill.topAnchor.constraint(equalTo: rootView.topAnchor, constant: 5),
            toolbarPill.centerXAnchor.constraint(equalTo: rootView.centerXAnchor),
            toolbarPill.heightAnchor.constraint(equalToConstant: 26),

            controlsStack.leadingAnchor.constraint(equalTo: toolbarPill.leadingAnchor, constant: 7),
            controlsStack.trailingAnchor.constraint(equalTo: toolbarPill.trailingAnchor, constant: -7),
            controlsStack.centerYAnchor.constraint(equalTo: toolbarPill.centerYAnchor),
        ])

        alphaValue = lyricOpacity
        syncToolbarVisuals()
        installTrackingArea()
    }

    private func makeSep() -> NSView {
        let v = NSView()
        v.wantsLayer = true
        v.layer?.backgroundColor = NSColor.white.withAlphaComponent(0.18).cgColor
        v.translatesAutoresizingMaskIntoConstraints = false
        v.widthAnchor.constraint(equalToConstant: 1).isActive = true
        v.heightAnchor.constraint(equalToConstant: 11).isActive = true
        return v
    }

    private func makeIconBtn(_ symbol: String, tip: String, action: Selector) -> NSButton {
        let b = NSButton()
        configureIconBtn(b, symbol: symbol, tip: tip, action: action)
        return b
    }

    private func configureIconBtn(_ btn: NSButton, symbol: String, tip: String, action: Selector) {
        btn.isBordered = false
        btn.bezelStyle = .regularSquare
        btn.image = NSImage(systemSymbolName: symbol, accessibilityDescription: tip)?
            .withSymbolConfiguration(NSImage.SymbolConfiguration(pointSize: 11, weight: .medium))
        btn.contentTintColor = NSColor.white.withAlphaComponent(0.90)
        btn.target = self
        btn.action = action
        btn.toolTip = tip
        btn.translatesAutoresizingMaskIntoConstraints = false
        btn.widthAnchor.constraint(equalToConstant: 21).isActive = true
        btn.heightAnchor.constraint(equalToConstant: 20).isActive = true
    }

    private func makeTextBtn(_ label: String, tip: String, width: CGFloat, action: Selector) -> NSButton {
        let btn = NSButton()
        btn.isBordered = false
        btn.bezelStyle = .regularSquare
        btn.attributedTitle = NSAttributedString(string: label, attributes: [
            .font: NSFont.monospacedDigitSystemFont(ofSize: 10, weight: .semibold),
            .foregroundColor: NSColor.white.withAlphaComponent(0.88),
        ])
        btn.target = self
        btn.action = action
        btn.toolTip = tip
        btn.translatesAutoresizingMaskIntoConstraints = false
        btn.widthAnchor.constraint(equalToConstant: width).isActive = true
        btn.heightAnchor.constraint(equalToConstant: 20).isActive = true
        return btn
    }

    private func syncToolbarVisuals() {
        let pal = resolvedPalette()
        colorDotBtn.contentTintColor = pal.previewDot
        colorDotBtn.toolTip = "切换歌词配色（当前：\(pal.name)）"
        karaokeBtn.contentTintColor = karaokeEnabled ? pal.previewDot : NSColor.white.withAlphaComponent(0.45)

        let laySym: String
        let layName: String
        switch layoutMode {
        case "h_single": laySym = "minus"; layName = "横向单行"
        case "v_single": laySym = "rectangle.portrait"; layName = "竖向单行"
        case "v_double": laySym = "rectangle.split.2x1"; layName = "竖向双行"
        default:         laySym = "rectangle.split.1x2"; layName = "横向双行"
        }
        layoutBtn.image = NSImage(systemSymbolName: laySym, accessibilityDescription: layName)?
            .withSymbolConfiguration(NSImage.SymbolConfiguration(pointSize: 11, weight: .medium))
        layoutBtn.toolTip = "排布模式：\(layName)（点击切换）"

        // In compact vertical strip keep essential buttons neatly inside width
        let isVert = isVerticalLyricLayout(layoutMode)
        let verticalKeep: Set<ObjectIdentifier> = [
            ObjectIdentifier(playPauseBtn),
            ObjectIdentifier(layoutBtn),
            ObjectIdentifier(settingsBtn),
            ObjectIdentifier(lockBtn),
            ObjectIdentifier(hideBtn),
        ]
        for sub in controlsStack.arrangedSubviews {
            sub.isHidden = isVert ? !verticalKeep.contains(ObjectIdentifier(sub)) : false
        }

        let lockSym = isLocked ? "lock.fill" : "lock.open"
        lockBtn.image = NSImage(systemSymbolName: lockSym, accessibilityDescription: "锁定")?
            .withSymbolConfiguration(NSImage.SymbolConfiguration(pointSize: 11, weight: .medium))
    }

    private func targetSizeForLayout() -> NSSize {
        switch layoutMode {
        case "h_single":
            return NSSize(width: 800, height: max(86, ceil(lyricFontSize * 1.45) + 46))
        case "v_single":
            let vSz = min(34, max(18, lyricFontSize * 0.88))
            return NSSize(width: max(132, ceil(vSz * 2.2) + 48), height: 540)
        case "v_double":
            let vSz = min(34, max(18, lyricFontSize * 0.88))
            let subSz = max(12, round(vSz * subScale))
            return NSSize(width: max(164, ceil(vSz * 1.35 + subSz * 1.35 + lineSpacing) + 60), height: 540)
        default: // h_double
            let subSz = max(12, round(lyricFontSize * subScale))
            return NSSize(width: 800, height: max(116, ceil(lyricFontSize * 1.38 + subSz * 1.38 + lineSpacing) + 52))
        }
    }

    private func applyLayoutFrameSize(animated: Bool) {
        let newSize = targetSizeForLayout()
        var nextOrigin = NSPoint(
            x: round(frame.midX - newSize.width / 2),
            y: round(frame.midY - newSize.height / 2)
        )
        nextOrigin = clampedOrigin(nextOrigin, size: newSize)
        setFrame(NSRect(origin: nextOrigin, size: newSize), display: true, animate: animated)
        syncToolbarVisuals()
        canvasView.needsDisplay = true
    }

    private func installTrackingArea() {
        if let old = trackingArea { rootView.removeTrackingArea(old) }
        let area = NSTrackingArea(
            rect: rootView.bounds,
            options: [.mouseEnteredAndExited, .activeAlways, .inVisibleRect],
            owner: self,
            userInfo: nil
        )
        rootView.addTrackingArea(area)
        trackingArea = area
    }

    override func mouseEntered(with event: NSEvent) {
        isHovered = true
        guard !isLocked else { return }
        pauseFadeTimer?.invalidate()
        NSAnimationContext.runAnimationGroup { ctx in
            ctx.duration = 0.16
            animator().alphaValue = lyricOpacity
            hoverBackdrop.animator().alphaValue = 0.42
            toolbarPill.animator().alphaValue = 1.0
        }
    }

    override func mouseExited(with event: NSEvent) {
        isHovered = false
        NSAnimationContext.runAnimationGroup { ctx in
            ctx.duration = 0.22
            hoverBackdrop.animator().alphaValue = 0.0
            toolbarPill.animator().alphaValue = 0.0
        }
        schedulePauseFadeIfNeeded()
    }

    override func mouseDown(with event: NSEvent) {
        guard !isLocked else { return }
        dragStartScreenPoint = NSEvent.mouseLocation
        dragStartOrigin = frame.origin
    }

    override func mouseDragged(with event: NSEvent) {
        guard !isLocked, let startPt = dragStartScreenPoint, let startOrig = dragStartOrigin else { return }
        let cur = NSEvent.mouseLocation
        setFrameOrigin(NSPoint(x: startOrig.x + (cur.x - startPt.x), y: startOrig.y + (cur.y - startPt.y)))
    }

    override func mouseUp(with event: NSEvent) {
        guard !isLocked, dragStartScreenPoint != nil else { return }
        dragStartScreenPoint = nil
        dragStartOrigin = nil
        saveCurrentPosition()
    }

    // MARK: - Karaoke, Cover Color & Pause Auto-Fade

    func updateCoverColor(r: CGFloat, g: CGFloat, b: CGFloat) {
        coverPalette = makeCoverDerivedPalette(r: r, g: g, b: b)
        if colorId == "cover" {
            canvasView.palette = resolvedPalette()
            syncToolbarVisuals()
        }
    }

    func updateLyric(main: String, sub: String, playing: Bool, lineStart: Double?, lineEnd: Double?, currentTime: Double?, rate: Double?) {
        canvasView.mainText = main.isEmpty ? "Attune · 知音" : main
        canvasView.subText = sub
        isPlaying = playing
        if playing { hasEverPlayed = true }
        playbackRate = rate ?? 1.0

        let sym = playing ? "pause.fill" : "play.fill"
        playPauseBtn.image = NSImage(systemSymbolName: sym, accessibilityDescription: "播放/暂停")?
            .withSymbolConfiguration(NSImage.SymbolConfiguration(pointSize: 11, weight: .medium))

        if let ls = lineStart, let le = lineEnd, let ct = currentTime, le > ls + 0.15 {
            self.lineStart = ls
            self.lineEnd = le
            self.anchorAudioTime = ct
            self.anchorWallTime = Date()
            updateKaraokeProgressNow()
        } else {
            self.lineStart = 0
            self.lineEnd = 0
            canvasView.progress = 1.0
        }

        if playing {
            pauseFadeTimer?.invalidate()
            pauseFadeTimer = nil
            ignoresMouseEvents = isLocked
            if isVisible && alphaValue < lyricOpacity - 0.02 {
                NSAnimationContext.runAnimationGroup { ctx in
                    ctx.duration = 0.28
                    animator().alphaValue = lyricOpacity
                }
            }
        } else {
            schedulePauseFadeIfNeeded()
        }
        refreshKaraokeTimer()
    }

    private func schedulePauseFadeIfNeeded() {
        pauseFadeTimer?.invalidate()
        pauseFadeTimer = nil
        guard isVisible, autoFadeOnPause, hasEverPlayed, !isPlaying, !isHovered else { return }
        pauseFadeTimer = Timer.scheduledTimer(withTimeInterval: 3.0, repeats: false) { [weak self] _ in
            Task { @MainActor in
                guard let s = self, s.isVisible, s.autoFadeOnPause, !s.isPlaying, !s.isHovered else { return }
                NSAnimationContext.runAnimationGroup({ ctx in
                    ctx.duration = 0.55
                    s.animator().alphaValue = 0.0
                }, completionHandler: { [weak s] in
                    Task { @MainActor in
                        // Never let an invisible faded-out panel swallow clicks on the main player bar beneath it!
                        if let panel = s, panel.alphaValue < 0.05 {
                            panel.ignoresMouseEvents = true
                        }
                    }
                })
            }
        }
    }

    private func updateKaraokeProgressNow() {
        guard karaokeEnabled, lineEnd > lineStart + 0.15 else {
            canvasView.progress = 1.0
            return
        }
        let elapsed = isPlaying ? Date().timeIntervalSince(anchorWallTime) * playbackRate : 0
        let nowAudio = anchorAudioTime + elapsed
        let p = (nowAudio - lineStart) / (lineEnd - lineStart)
        canvasView.progress = CGFloat(min(1.0, max(0.0, p)))
    }

    private func refreshKaraokeTimer() {
        let shouldRun = isVisible && isPlaying && karaokeEnabled && lineEnd > lineStart + 0.15
        if shouldRun && karaokeTimer == nil {
            karaokeTimer = Timer.scheduledTimer(withTimeInterval: 1.0 / 30.0, repeats: true) { [weak self] _ in
                Task { @MainActor in self?.updateKaraokeProgressNow() }
            }
        } else if !shouldRun {
            karaokeTimer?.invalidate()
            karaokeTimer = nil
        }
    }

    // MARK: - Complete Configuration Setters

    func setLayout(_ mode: String) {
        layoutMode = normalizeLyricLayout(mode)
        canvasView.layoutMode = layoutMode
        UserDefaults.standard.set(layoutMode, forKey: PrefKey.lyricsLayout)
        applyLayoutFrameSize(animated: true)
        if isVisible { alphaValue = lyricOpacity }
        onStateChanged?()
    }

    func setLineSpacing(_ spacing: CGFloat) {
        lineSpacing = min(64, max(0, spacing))
        canvasView.lineSpacing = lineSpacing
        UserDefaults.standard.set(Double(lineSpacing), forKey: PrefKey.lyricsSpacing)
        applyLayoutFrameSize(animated: false)
        if isVisible { alphaValue = lyricOpacity }
        onStateChanged?()
    }

    func setSubScale(_ scalePercent: CGFloat) {
        let ratio = scalePercent > 1.5 ? (scalePercent / 100.0) : scalePercent
        subScale = min(1.0, max(0.50, ratio))
        canvasView.subScale = subScale
        UserDefaults.standard.set(Double(subScale), forKey: PrefKey.lyricsSubScale)
        applyLayoutFrameSize(animated: false)
        if isVisible { alphaValue = lyricOpacity }
        onStateChanged?()
    }

    func setFontFamily(_ fam: String) {
        let valid = ["system", "serif", "rounded", "kaiti"]
        fontFamily = valid.contains(fam) ? fam : "system"
        canvasView.fontFamily = fontFamily
        UserDefaults.standard.set(fontFamily, forKey: PrefKey.lyricsFontFam)
        if isVisible { alphaValue = lyricOpacity }
        onStateChanged?()
    }

    func setFontWeight(_ w: String) {
        let valid = ["regular", "medium", "bold"]
        fontWeight = valid.contains(w) ? w : "bold"
        canvasView.fontWeight = fontWeight
        UserDefaults.standard.set(fontWeight, forKey: PrefKey.lyricsWeight)
        if isVisible { alphaValue = lyricOpacity }
        onStateChanged?()
    }

    func setAlignment(_ align: String) {
        let valid = ["center", "left", "right"]
        textAlign = valid.contains(align) ? align : "center"
        canvasView.textAlign = textAlign
        UserDefaults.standard.set(textAlign, forKey: PrefKey.lyricsAlign)
        if isVisible { alphaValue = lyricOpacity }
        onStateChanged?()
    }

    func setStrokeLevel(_ lvl: String) {
        let valid = ["soft", "medium", "strong"]
        strokeLevel = valid.contains(lvl) ? lvl : "medium"
        canvasView.strokeLevel = strokeLevel
        UserDefaults.standard.set(strokeLevel, forKey: PrefKey.lyricsStroke)
        if isVisible { alphaValue = lyricOpacity }
        onStateChanged?()
    }

    func setColor(_ id: String) {
        let validIds = kStaticLyricPalettes.map(\.id)
        colorId = validIds.contains(id) ? id : "cover"
        canvasView.palette = resolvedPalette()
        UserDefaults.standard.set(colorId, forKey: PrefKey.lyricsColor)
        syncToolbarVisuals()
        if isVisible { alphaValue = lyricOpacity }
        onStateChanged?()
    }

    func setKaraoke(_ enabled: Bool) {
        karaokeEnabled = enabled
        canvasView.karaokeEnabled = enabled
        UserDefaults.standard.set(enabled, forKey: PrefKey.lyricsKaraoke)
        updateKaraokeProgressNow()
        refreshKaraokeTimer()
        syncToolbarVisuals()
        onStateChanged?()
    }

    func setOpacity(_ value: CGFloat) {
        lyricOpacity = min(1.0, max(0.40, value))
        UserDefaults.standard.set(Double(lyricOpacity), forKey: PrefKey.lyricsOpacity)
        if isVisible {
            NSAnimationContext.runAnimationGroup { ctx in
                ctx.duration = 0.16
                animator().alphaValue = lyricOpacity
            }
        }
        onStateChanged?()
    }

    func setAutoFadeOnPause(_ enabled: Bool) {
        autoFadeOnPause = enabled
        UserDefaults.standard.set(enabled, forKey: PrefKey.lyricsAutoFade)
        if !enabled && isVisible {
            pauseFadeTimer?.invalidate()
            NSAnimationContext.runAnimationGroup { ctx in
                ctx.duration = 0.2
                animator().alphaValue = lyricOpacity
            }
        } else {
            schedulePauseFadeIfNeeded()
        }
        onStateChanged?()
    }

    func setFontSize(_ size: CGFloat) {
        lyricFontSize = min(44, max(18, size))
        canvasView.fontSize = lyricFontSize
        UserDefaults.standard.set(Double(lyricFontSize), forKey: PrefKey.lyricsFontSize)
        applyLayoutFrameSize(animated: false)
        if isVisible { alphaValue = lyricOpacity }
        onStateChanged?()
    }

    func adjustFontSize(delta: CGFloat) {
        setFontSize(lyricFontSize + delta)
    }

    func setVisibleState(_ visible: Bool) {
        if visible {
            alphaValue = lyricOpacity
            ignoresMouseEvents = isLocked
            orderFrontRegardless()
            schedulePauseFadeIfNeeded()
        } else {
            pauseFadeTimer?.invalidate()
            ignoresMouseEvents = true
            orderOut(nil)
            unlockChip.hideSmoothly()
        }
        UserDefaults.standard.set(visible, forKey: PrefKey.lyricsVisible)
        refreshKaraokeTimer()
        refreshUnlockWatcher()
    }

    func setLocked(_ locked: Bool) {
        isLocked = locked
        ignoresMouseEvents = locked
        if locked {
            hoverBackdrop.alphaValue = 0.0
            toolbarPill.alphaValue = 0.0
        } else {
            unlockChip.hideSmoothly()
            if isVisible { alphaValue = lyricOpacity }
        }
        UserDefaults.standard.set(locked, forKey: PrefKey.lyricsLocked)
        syncToolbarVisuals()
        refreshUnlockWatcher()
    }

    private func refreshUnlockWatcher() {
        let shouldWatch = isVisible && isLocked
        if shouldWatch && unlockWatchTimer == nil {
            lockedHoverTicks = 0
            unlockWatchTimer = Timer.scheduledTimer(withTimeInterval: 0.14, repeats: true) { [weak self] _ in
                Task { @MainActor in self?.checkLockedCursorHover() }
            }
        } else if !shouldWatch {
            unlockWatchTimer?.invalidate()
            unlockWatchTimer = nil
            lockedHoverTicks = 0
            unlockChip.hideSmoothly()
        }
    }

    private func checkLockedCursorHover() {
        guard isVisible && isLocked && alphaValue > 0.05 else {
            unlockChip.hideSmoothly()
            return
        }
        let mouse = NSEvent.mouseLocation
        let hoverRect = frame.insetBy(dx: 16, dy: -6)
        let chipRect = unlockChip.isVisible ? unlockChip.frame.insetBy(dx: -14, dy: -14) : .zero
        if hoverRect.contains(mouse) || chipRect.contains(mouse) {
            lockedHoverTicks += 1
            if lockedHoverTicks >= 2 && !unlockChip.isVisible {
                unlockChip.showNear(frame)
            }
        } else {
            lockedHoverTicks = 0
            if unlockChip.isVisible { unlockChip.hideSmoothly() }
        }
    }

    func saveCurrentPosition() {
        let ud = UserDefaults.standard
        ud.set(Double(frame.origin.x), forKey: PrefKey.lyricsOriginX)
        ud.set(Double(frame.origin.y), forKey: PrefKey.lyricsOriginY)
        ud.set(true, forKey: PrefKey.lyricsHasPos)
    }

    func restoreSavedPosition() {
        let ud = UserDefaults.standard
        let vf = (NSScreen.main ?? NSScreen.screens.first)?.visibleFrame ?? NSRect(x: 0, y: 0, width: 1440, height: 900)
        if ud.bool(forKey: PrefKey.lyricsHasPos) {
            var saved = NSPoint(x: ud.double(forKey: PrefKey.lyricsOriginX), y: ud.double(forKey: PrefKey.lyricsOriginY))
            // One-time lift migration so old default position never overlaps the floating bottom player bar
            if !ud.bool(forKey: PrefKey.lyricsPosV2) {
                ud.set(true, forKey: PrefKey.lyricsPosV2)
                if !isVerticalLyricLayout(layoutMode) && saved.y < vf.minY + 95 {
                    saved.y = round(vf.minY + 114)
                    ud.set(Double(saved.y), forKey: PrefKey.lyricsOriginY)
                }
            }
            setFrameOrigin(clampedOrigin(saved, size: frame.size))
        } else {
            ud.set(true, forKey: PrefKey.lyricsPosV2)
            resetPosition(animated: false)
        }
    }

    func resetPosition(animated: Bool = true) {
        UserDefaults.standard.set(false, forKey: PrefKey.lyricsHasPos)
        let vf = (NSScreen.main ?? NSScreen.screens.first)?.visibleFrame ?? NSRect(x: 0, y: 0, width: 1440, height: 900)
        let sz = targetSizeForLayout()
        let origin: NSPoint
        if isVerticalLyricLayout(layoutMode) {
            origin = NSPoint(x: round(vf.maxX - sz.width - 20), y: round(vf.midY - sz.height / 2))
        } else {
            origin = NSPoint(x: round(vf.midX - sz.width / 2), y: round(vf.minY + 114))
        }
        setFrame(NSRect(origin: origin, size: sz), display: true, animate: animated)
    }

    private func clampedOrigin(_ point: NSPoint, size: NSSize) -> NSPoint {
        let rect = NSRect(origin: point, size: size)
        for scr in NSScreen.screens {
            if scr.visibleFrame.intersects(rect) {
                let vf = scr.visibleFrame
                let cx = min(max(point.x, vf.minX - 40), vf.maxX - size.width + 40)
                let cy = min(max(point.y, vf.minY + 4), vf.maxY - size.height - 4)
                return NSPoint(x: cx, y: cy)
            }
        }
        let vf = (NSScreen.main ?? NSScreen.screens.first)?.visibleFrame ?? NSRect(x: 0, y: 0, width: 1440, height: 900)
        return NSPoint(x: round(vf.midX - size.width / 2), y: round(vf.minY + 114))
    }

    @objc private func handlePrev() { onAction?("prev") }
    @objc private func handlePlayPause() { onAction?("togglePlay") }
    @objc private func handleNext() { onAction?("next") }
    @objc private func handleOpenLyricsSettings() { onAction?("openDesktopLyricsPrefs") }
    @objc private func handleCycleLayout() {
        let order = ["h_double", "h_single", "v_double", "v_single"]
        let next = order[((order.firstIndex(of: layoutMode) ?? 0) + 1) % order.count]
        setLayout(next)
    }
    @objc private func handleCycleColor() {
        let idx = kStaticLyricPalettes.firstIndex { $0.id == colorId } ?? 0
        setColor(kStaticLyricPalettes[(idx + 1) % kStaticLyricPalettes.count].id)
    }
    @objc private func handleFontDec() { adjustFontSize(delta: -2) }
    @objc private func handleFontInc() { adjustFontSize(delta: 2) }
    @objc private func handleToggleKaraoke() { setKaraoke(!karaokeEnabled) }
    @objc private func handleToggleLock() { setLocked(!isLocked); onStateChanged?() }
    @objc private func handleHideLyrics() { setVisibleState(false); onStateChanged?() }
}

// MARK: - Main Application Delegate

// ============================================================================
// Native macOS Control Center Menu Bar Button Card (NSPopover)
// ============================================================================
@MainActor
private final class StatusBarCardController: NSViewController {
    var onAction: ((String) -> Void)?

    private let coverView = NSImageView()
    private let titleLabel = NSTextField(labelWithString: "Attune · 知音")
    private let subLabel = NSTextField(labelWithString: "未在播放")
    private let prevBtn = NSButton()
    private let playBtn = NSButton()
    private let nextBtn = NSButton()

    private let lyricsBtn = NSButton()
    private let lockBtn = NSButton()
    private let karaokeBtn = NSButton()
    private let miniBtn = NSButton()

    private let accentColor = NSColor(calibratedRed: 0.369, green: 0.361, blue: 0.902, alpha: 1.0)
    private var isPlaying = false

    override func loadView() {
        let root = NSVisualEffectView(frame: NSRect(x: 0, y: 0, width: 292, height: 256))
        root.material = .popover
        root.blendingMode = .behindWindow
        root.state = .active
        self.view = root

        // 1. Top Now-Playing Row (Artwork + Title/Artist)
        coverView.translatesAutoresizingMaskIntoConstraints = false
        coverView.wantsLayer = true
        coverView.layer?.cornerRadius = 10
        coverView.layer?.masksToBounds = true
        coverView.layer?.backgroundColor = NSColor.quaternaryLabelColor.cgColor
        coverView.imageScaling = .scaleProportionallyUpOrDown
        coverView.image = NSImage(systemSymbolName: "music.note", accessibilityDescription: nil)
        coverView.contentTintColor = .secondaryLabelColor
        root.addSubview(coverView)

        titleLabel.translatesAutoresizingMaskIntoConstraints = false
        titleLabel.font = NSFont.systemFont(ofSize: 13.5, weight: .semibold)
        titleLabel.lineBreakMode = .byTruncatingTail
        root.addSubview(titleLabel)

        subLabel.translatesAutoresizingMaskIntoConstraints = false
        subLabel.font = NSFont.systemFont(ofSize: 11.5, weight: .regular)
        subLabel.textColor = .secondaryLabelColor
        subLabel.lineBreakMode = .byTruncatingTail
        root.addSubview(subLabel)

        // 2. Tactile Transport Control Buttons Row
        styleCircleBtn(prevBtn, symbol: "backward.fill", size: 36, iconPt: 13.5, primary: false)
        styleCircleBtn(playBtn, symbol: "play.fill", size: 44, iconPt: 16.5, primary: true)
        styleCircleBtn(nextBtn, symbol: "forward.fill", size: 36, iconPt: 13.5, primary: false)
        prevBtn.target = self; prevBtn.action = #selector(tapPrev)
        playBtn.target = self; playBtn.action = #selector(tapPlay)
        nextBtn.target = self; nextBtn.action = #selector(tapNext)

        let transportStack = NSStackView(views: [prevBtn, playBtn, nextBtn])
        transportStack.translatesAutoresizingMaskIntoConstraints = false
        transportStack.orientation = .horizontal
        transportStack.alignment = .centerY
        transportStack.spacing = 18
        root.addSubview(transportStack)

        // 3. 2x2 Control Center Toggle Pill Buttons Grid
        styleTogglePill(lyricsBtn, title: "桌面歌词", symbol: "captions.bubble.fill", active: false)
        styleTogglePill(lockBtn, title: "锁定穿透", symbol: "lock.fill", active: false)
        styleTogglePill(karaokeBtn, title: "卡拉OK", symbol: "sparkles", active: false)
        styleTogglePill(miniBtn, title: "迷你窗口", symbol: "pip.enter", active: false)
        lyricsBtn.target = self; lyricsBtn.action = #selector(tapLyrics)
        lockBtn.target = self; lockBtn.action = #selector(tapLock)
        karaokeBtn.target = self; karaokeBtn.action = #selector(tapKaraoke)
        miniBtn.target = self; miniBtn.action = #selector(tapMini)

        let row1 = NSStackView(views: [lyricsBtn, lockBtn])
        row1.orientation = .horizontal; row1.distribution = .fillEqually; row1.spacing = 8
        let row2 = NSStackView(views: [karaokeBtn, miniBtn])
        row2.orientation = .horizontal; row2.distribution = .fillEqually; row2.spacing = 8
        let gridStack = NSStackView(views: [row1, row2])
        gridStack.translatesAutoresizingMaskIntoConstraints = false
        gridStack.orientation = .vertical
        gridStack.distribution = .fillEqually
        gridStack.spacing = 8
        root.addSubview(gridStack)

        // 4. Hairline Separator + Footer Action Pill Row
        let sep = NSBox()
        sep.translatesAutoresizingMaskIntoConstraints = false
        sep.boxType = .separator
        root.addSubview(sep)

        let resetBtn = makeFootBtn("重置位置", action: #selector(tapResetPos))
        let showBtn  = makeFootBtn("主窗口", action: #selector(tapShowWin))
        let prefBtn  = makeFootBtn("偏好设置", action: #selector(tapPrefs))
        let quitBtn  = makeFootBtn("退出", action: #selector(tapQuit))
        let footStack = NSStackView(views: [resetBtn, showBtn, prefBtn, quitBtn])
        footStack.translatesAutoresizingMaskIntoConstraints = false
        footStack.orientation = .horizontal
        footStack.distribution = .fillEqually
        footStack.spacing = 6
        root.addSubview(footStack)

        NSLayoutConstraint.activate([
            coverView.topAnchor.constraint(equalTo: root.topAnchor, constant: 14),
            coverView.leadingAnchor.constraint(equalTo: root.leadingAnchor, constant: 14),
            coverView.widthAnchor.constraint(equalToConstant: 44),
            coverView.heightAnchor.constraint(equalToConstant: 44),

            titleLabel.topAnchor.constraint(equalTo: coverView.topAnchor, constant: 4),
            titleLabel.leadingAnchor.constraint(equalTo: coverView.trailingAnchor, constant: 10),
            titleLabel.trailingAnchor.constraint(equalTo: root.trailingAnchor, constant: -14),

            subLabel.topAnchor.constraint(equalTo: titleLabel.bottomAnchor, constant: 3),
            subLabel.leadingAnchor.constraint(equalTo: titleLabel.leadingAnchor),
            subLabel.trailingAnchor.constraint(equalTo: titleLabel.trailingAnchor),

            transportStack.topAnchor.constraint(equalTo: coverView.bottomAnchor, constant: 12),
            transportStack.centerXAnchor.constraint(equalTo: root.centerXAnchor),
            prevBtn.widthAnchor.constraint(equalToConstant: 36),
            prevBtn.heightAnchor.constraint(equalToConstant: 36),
            playBtn.widthAnchor.constraint(equalToConstant: 44),
            playBtn.heightAnchor.constraint(equalToConstant: 44),
            nextBtn.widthAnchor.constraint(equalToConstant: 36),
            nextBtn.heightAnchor.constraint(equalToConstant: 36),

            gridStack.topAnchor.constraint(equalTo: transportStack.bottomAnchor, constant: 12),
            gridStack.leadingAnchor.constraint(equalTo: root.leadingAnchor, constant: 14),
            gridStack.trailingAnchor.constraint(equalTo: root.trailingAnchor, constant: -14),
            gridStack.heightAnchor.constraint(equalToConstant: 76),

            sep.topAnchor.constraint(equalTo: gridStack.bottomAnchor, constant: 11),
            sep.leadingAnchor.constraint(equalTo: root.leadingAnchor, constant: 14),
            sep.trailingAnchor.constraint(equalTo: root.trailingAnchor, constant: -14),

            footStack.topAnchor.constraint(equalTo: sep.bottomAnchor, constant: 8),
            footStack.leadingAnchor.constraint(equalTo: root.leadingAnchor, constant: 12),
            footStack.trailingAnchor.constraint(equalTo: root.trailingAnchor, constant: -12),
            footStack.heightAnchor.constraint(equalToConstant: 26),
        ])
    }

    private func styleCircleBtn(_ btn: NSButton, symbol: String, size: CGFloat, iconPt: CGFloat, primary: Bool) {
        btn.translatesAutoresizingMaskIntoConstraints = false
        btn.isBordered = false
        btn.wantsLayer = true
        btn.layer?.cornerRadius = size / 2.0
        btn.layer?.backgroundColor = primary
            ? accentColor.cgColor
            : NSColor.labelColor.withAlphaComponent(0.08).cgColor
        let cfg = NSImage.SymbolConfiguration(pointSize: iconPt, weight: .semibold)
        let img = NSImage(systemSymbolName: symbol, accessibilityDescription: nil)?.withSymbolConfiguration(cfg)
        btn.image = img
        btn.imagePosition = .imageOnly
        btn.contentTintColor = primary ? .white : .labelColor
    }

    private func styleTogglePill(_ btn: NSButton, title: String, symbol: String, active: Bool) {
        btn.translatesAutoresizingMaskIntoConstraints = false
        btn.isBordered = false
        btn.wantsLayer = true
        btn.layer?.cornerRadius = 10
        btn.layer?.backgroundColor = active
            ? accentColor.cgColor
            : NSColor.labelColor.withAlphaComponent(0.07).cgColor
        btn.imagePosition = .imageLeading
        btn.imageHugsTitle = true
        let cfg = NSImage.SymbolConfiguration(pointSize: 11.5, weight: .semibold)
        btn.image = NSImage(systemSymbolName: symbol, accessibilityDescription: title)?.withSymbolConfiguration(cfg)
        btn.contentTintColor = active ? .white : .labelColor
        let attrs: [NSAttributedString.Key: Any] = [
            .font: NSFont.systemFont(ofSize: 12, weight: .medium),
            .foregroundColor: active ? NSColor.white : NSColor.labelColor,
        ]
        btn.attributedTitle = NSAttributedString(string: " " + title, attributes: attrs)
    }

    private func makeFootBtn(_ title: String, action: Selector) -> NSButton {
        let b = NSButton(title: title, target: self, action: action)
        b.translatesAutoresizingMaskIntoConstraints = false
        b.isBordered = false
        b.wantsLayer = true
        b.layer?.cornerRadius = 7
        b.layer?.backgroundColor = NSColor.labelColor.withAlphaComponent(0.055).cgColor
        b.font = NSFont.systemFont(ofSize: 11, weight: .medium)
        b.contentTintColor = .secondaryLabelColor
        return b
    }

    func updateTrack(title: String, artist: String, playing: Bool, cover: NSImage?) {
        isPlaying = playing
        titleLabel.stringValue = title.isEmpty ? "Attune · 知音" : title
        subLabel.stringValue = title.isEmpty ? "未在播放" : "\(playing ? "正在播放" : "已暂停") · \(artist)"
        let cfg = NSImage.SymbolConfiguration(pointSize: 16.5, weight: .semibold)
        playBtn.image = NSImage(
            systemSymbolName: playing ? "pause.fill" : "play.fill",
            accessibilityDescription: playing ? "暂停" : "播放"
        )?.withSymbolConfiguration(cfg)
        if let img = cover {
            coverView.image = img
            coverView.contentTintColor = nil
        } else if title.isEmpty {
            coverView.image = NSImage(systemSymbolName: "music.note", accessibilityDescription: nil)
            coverView.contentTintColor = .secondaryLabelColor
        }
    }

    func updateToggles(lyricsOn: Bool, locked: Bool, karaoke: Bool, mini: Bool) {
        styleTogglePill(lyricsBtn, title: "桌面歌词", symbol: "captions.bubble.fill", active: lyricsOn)
        styleTogglePill(lockBtn, title: locked ? "已锁定" : "锁定穿透", symbol: locked ? "lock.fill" : "lock.open.fill", active: locked)
        styleTogglePill(karaokeBtn, title: "卡拉OK", symbol: "sparkles", active: karaoke)
        styleTogglePill(miniBtn, title: "迷你窗口", symbol: "pip.enter", active: mini)
    }

    @objc private func tapPrev() { onAction?("prev") }
    @objc private func tapPlay() { onAction?("togglePlay") }
    @objc private func tapNext() { onAction?("next") }
    @objc private func tapLyrics() { onAction?("toggleDesktopLyrics") }
    @objc private func tapLock() { onAction?("toggleDesktopLyricsLock") }
    @objc private func tapKaraoke() { onAction?("toggleKaraoke") }
    @objc private func tapMini() { onAction?("toggleMiniMode") }
    @objc private func tapResetPos() { onAction?("resetLyricsPos") }
    @objc private func tapShowWin() { onAction?("showMainWindow") }
    @objc private func tapPrefs() { onAction?("openPrefs") }
    @objc private func tapQuit() { onAction?("quitApp") }
}

@MainActor
final class AttuneAppDelegate: NSObject, NSApplicationDelegate, NSWindowDelegate, WKScriptMessageHandler, WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate {
    private var mainWindow: NSWindow!
    private var sidebarVibrancy: NSVisualEffectView!
    private var playerVibrancy: NSVisualEffectView!
    private var sidebarDragView: TitlebarDragView!
    private var topEdgeDragView: TitlebarDragView!
    private var playerVibrancyHeight: NSLayoutConstraint!
    private var webView: WKWebView!
    private var lyricsPanel: DesktopLyricsPanel!
    private var statusItem: NSStatusItem!
    private var statusPopover: NSPopover!
    private var statusCardVC: StatusBarCardController!
    private var cachedCoverImage: NSImage?
    private var lastTrackTitle: String = ""
    private var lastTrackArtist: String = ""
    private var lastTrackPlaying: Bool = false

    private var menuNowPlayingItem = NSMenuItem(title: "Attune 知音 · 未在播放", action: nil, keyEquivalent: "")
    private var menuPlayPauseItem = NSMenuItem()
    private var menuMiniModeItem = NSMenuItem()
    private var menuToggleLyricsItem = NSMenuItem()
    private var menuLockLyricsItem = NSMenuItem()
    private var menuKaraokeItem = NSMenuItem()
    private var menuAutoFadeItem = NSMenuItem()

    private var managedBackend: Process?
    private var activePort: Int = kDefaultPort
    private var baseURLString: String { "http://127.0.0.1:\(activePort)" }
    private var backendCrashCount: Int = 0
    private var lastBackendError: String = ""
    private var pendingDownloads: [ObjectIdentifier: URL] = [:]
    private var currentThemeSetting: String = "system"
    private var currentIconId = kDefaultAppIconId
    private var isMiniMode: Bool = false
    private var savedFullWindowFrame: NSRect = NSRect(x: 0, y: 0, width: 1240, height: 790)
    private var lastArtworkURL: String = ""
    private var cachedArtwork: MPMediaItemArtwork?
    private var isQuitting = false

    func applicationDidFinishLaunching(_ notification: Notification) {
        PrefKey.migrateLegacyDefaultsIfNeeded()
        // Restore a previous choice before the web view requests the native state.
        let savedIcon = UserDefaults.standard.string(forKey: PrefKey.appIconId) ?? kDefaultAppIconId
        if !applyAppIcon(savedIcon, persistToBundle: false), savedIcon != kDefaultAppIconId {
            applyAppIcon(kDefaultAppIconId, persistToBundle: false)
        }

        setupAppMainMenu()
        setupMainWindow()
        setupDesktopLyrics()
        setupStatusBar()
        setupSystemMediaKeys()

        currentThemeSetting = UserDefaults.standard.string(forKey: PrefKey.lastTheme) ?? "system"
        applyWindowTheme(currentThemeSetting)

        DistributedNotificationCenter.default().addObserver(
            self,
            selector: #selector(handleSystemThemeChanged),
            name: Notification.Name("AppleInterfaceThemeChangedNotification"),
            object: nil
        )

        loadBootSplashHTML()
        mainWindow.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)

        Task { @MainActor in
            await ensureBackendAndLoad()
        }
    }

    func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows flag: Bool) -> Bool {
        showMainWindow()
        return true
    }

    func applicationWillTerminate(_ notification: Notification) {
        isQuitting = true
        if isMiniMode { saveMiniOrigin() }
        if let proc = managedBackend, proc.isRunning { proc.terminate() }
    }

    func windowShouldClose(_ sender: NSWindow) -> Bool {
        if isQuitting { return true }
        sender.orderOut(nil)
        return false
    }

    func windowDidMove(_ notification: Notification) {
        if isMiniMode { saveMiniOrigin() }
    }

    @objc private func handleSystemThemeChanged() {
        if currentThemeSetting == "system" { applyWindowTheme("system") }
    }

    private func systemPrefersDark() -> Bool {
        UserDefaults.standard.string(forKey: "AppleInterfaceStyle") == "Dark"
    }

    // MARK: - App icon (Dock + Finder)

    @discardableResult
    private func applyAppIcon(_ iconId: String, persistToBundle: Bool) -> Bool {
        guard iconId.range(of: #"^attune_[a-z0-9_]+\z"#, options: .regularExpression) != nil else { return false }
        let candidates = [
            Bundle.main.resourceURL?.appendingPathComponent("icons/\(iconId).png").path,
            "\(kDefaultRepoRoot)/desktop/macos/icons/\(iconId).png",
            "\(kDefaultRepoRoot)/attune/web/assets/icons/\(iconId).png",
        ].compactMap { $0 }

        for p in candidates {
            if FileManager.default.fileExists(atPath: p), let img = NSImage(contentsOfFile: p) {
                currentIconId = iconId
                NSApp.applicationIconImage = img
                if persistToBundle {
                    UserDefaults.standard.set(iconId, forKey: PrefKey.appIconId)
                    if Bundle.main.bundlePath.hasSuffix(".app") {
                        // Returning to the default restores the bundled icon for future updates.
                        let customIcon = iconId == kDefaultAppIconId ? nil : img
                        NSWorkspace.shared.setIcon(customIcon, forFile: Bundle.main.bundlePath, options: [])
                    }
                }
                return true
            }
        }
        return false
    }

    // MARK: - Main Window (Glass ONLY on Sidebar + Bottom Player Bar!)

    private func setupMainWindow() {
        let initialFrame = NSRect(x: 0, y: 0, width: 1240, height: 790)
        mainWindow = NSWindow(
            contentRect: initialFrame,
            styleMask: [.titled, .closable, .miniaturizable, .resizable, .fullSizeContentView],
            backing: .buffered,
            defer: false
        )
        mainWindow.title = "Attune · 知音"
        mainWindow.titlebarAppearsTransparent = true
        mainWindow.titleVisibility = .hidden
        mainWindow.isMovableByWindowBackground = false
        mainWindow.minSize = NSSize(width: 980, height: 650)
        mainWindow.center()
        mainWindow.setFrameAutosaveName(PrefKey.windowFrame)
        savedFullWindowFrame = mainWindow.frame
        mainWindow.delegate = self

        let container = NSView(frame: mainWindow.contentRect(forFrameRect: mainWindow.frame))
        container.autoresizingMask = [.width, .height]

        sidebarVibrancy = NSVisualEffectView()
        sidebarVibrancy.material = .sidebar
        sidebarVibrancy.blendingMode = .behindWindow
        sidebarVibrancy.state = .followsWindowActiveState
        sidebarVibrancy.translatesAutoresizingMaskIntoConstraints = false
        container.addSubview(sidebarVibrancy)

        playerVibrancy = NSVisualEffectView()
        playerVibrancy.material = .headerView
        playerVibrancy.blendingMode = .behindWindow
        playerVibrancy.state = .active
        playerVibrancy.translatesAutoresizingMaskIntoConstraints = false
        container.addSubview(playerVibrancy)

        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()
        config.mediaTypesRequiringUserActionForPlayback = []
        config.userContentController.add(self, name: "attune")
        config.preferences.setValue(true, forKey: "developerExtrasEnabled")

        webView = WKWebView(frame: container.bounds, configuration: config)
        webView.autoresizingMask = [.width, .height]
        webView.navigationDelegate = self
        webView.uiDelegate = self
        webView.setValue(false, forKey: "drawsBackground")
        container.addSubview(webView)

        sidebarDragView = TitlebarDragView()
        sidebarDragView.translatesAutoresizingMaskIntoConstraints = false
        sidebarDragView.regions = [NSRect(x: 74, y: 0, width: kSidebarWidth - 74, height: 36)]
        container.addSubview(sidebarDragView)

        topEdgeDragView = TitlebarDragView()
        topEdgeDragView.translatesAutoresizingMaskIntoConstraints = false
        topEdgeDragView.regions = [NSRect(x: kSidebarWidth, y: 0, width: 4096, height: 10)]
        container.addSubview(topEdgeDragView)

        playerVibrancyHeight = playerVibrancy.heightAnchor.constraint(equalToConstant: kPlayerHeight)

        NSLayoutConstraint.activate([
            sidebarVibrancy.topAnchor.constraint(equalTo: container.topAnchor),
            sidebarVibrancy.bottomAnchor.constraint(equalTo: container.bottomAnchor),
            sidebarVibrancy.leadingAnchor.constraint(equalTo: container.leadingAnchor),
            sidebarVibrancy.widthAnchor.constraint(equalToConstant: kSidebarWidth),

            playerVibrancy.leadingAnchor.constraint(equalTo: container.leadingAnchor),
            playerVibrancy.trailingAnchor.constraint(equalTo: container.trailingAnchor),
            playerVibrancy.bottomAnchor.constraint(equalTo: container.bottomAnchor),
            playerVibrancyHeight,

            sidebarDragView.topAnchor.constraint(equalTo: container.topAnchor),
            sidebarDragView.leadingAnchor.constraint(equalTo: container.leadingAnchor, constant: 74),
            sidebarDragView.widthAnchor.constraint(equalToConstant: 246),
            sidebarDragView.heightAnchor.constraint(equalToConstant: 36),

            topEdgeDragView.topAnchor.constraint(equalTo: container.topAnchor),
            topEdgeDragView.leadingAnchor.constraint(equalTo: container.leadingAnchor, constant: 74),
            topEdgeDragView.trailingAnchor.constraint(equalTo: container.trailingAnchor),
            topEdgeDragView.heightAnchor.constraint(equalToConstant: 66),
        ])
        playerVibrancy.isHidden = true

        mainWindow.contentView = container
    }

    // MARK: - Floating Mini Player Mode (⌘⇧M)

    private func saveMiniOrigin() {
        let ud = UserDefaults.standard
        ud.set(Double(mainWindow.frame.origin.x), forKey: PrefKey.miniOriginX)
        ud.set(Double(mainWindow.frame.origin.y), forKey: PrefKey.miniOriginY)
        ud.set(true, forKey: PrefKey.miniHasPos)
    }

    private func isNativeGlassTheme(_ theme: String) -> Bool {
        theme == "system" || theme == "light" || theme == "dark"
    }

    private func setMiniPlayerMode(_ enable: Bool) {
        guard enable != isMiniMode else { return }
        isMiniMode = enable
        let nativeGlass = isNativeGlassTheme(currentThemeSetting)

        if enable {
            savedFullWindowFrame = mainWindow.frame
            mainWindow.setFrameAutosaveName("")
            sidebarVibrancy.isHidden = true
            sidebarDragView.isHidden = true
            topEdgeDragView.isHidden = true
            playerVibrancy.isHidden = !nativeGlass
            playerVibrancyHeight.constant = 112

            mainWindow.standardWindowButton(.closeButton)?.isHidden = true
            mainWindow.standardWindowButton(.miniaturizeButton)?.isHidden = true
            mainWindow.standardWindowButton(.zoomButton)?.isHidden = true

            let miniSize = NSSize(width: 360, height: 102)
            mainWindow.minSize = miniSize
            mainWindow.maxSize = NSSize(width: 480, height: 108)
            mainWindow.level = .floating
            mainWindow.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary]
            mainWindow.isMovableByWindowBackground = true

            let ud = UserDefaults.standard
            let origin: NSPoint
            if ud.bool(forKey: PrefKey.miniHasPos) {
                origin = NSPoint(x: ud.double(forKey: PrefKey.miniOriginX), y: ud.double(forKey: PrefKey.miniOriginY))
            } else {
                let vf = (NSScreen.main ?? NSScreen.screens.first)?.visibleFrame ?? NSRect(x: 0, y: 0, width: 1440, height: 900)
                origin = NSPoint(x: vf.maxX - miniSize.width - 24, y: vf.maxY - miniSize.height - 24)
            }
            mainWindow.setFrame(NSRect(origin: origin, size: miniSize), display: true, animate: true)
        } else {
            saveMiniOrigin()
            mainWindow.level = .normal
            mainWindow.collectionBehavior = []
            mainWindow.isMovableByWindowBackground = false
            mainWindow.minSize = NSSize(width: 980, height: 650)
            mainWindow.maxSize = NSSize(width: 10000, height: 10000)

            mainWindow.standardWindowButton(.closeButton)?.isHidden = false
            mainWindow.standardWindowButton(.miniaturizeButton)?.isHidden = false
            mainWindow.standardWindowButton(.zoomButton)?.isHidden = false

            sidebarVibrancy.isHidden = !nativeGlass
            playerVibrancy.isHidden = true
            playerVibrancyHeight.constant = kPlayerHeight
            sidebarDragView.isHidden = false
            topEdgeDragView.isHidden = false

            mainWindow.setFrame(savedFullWindowFrame, display: true, animate: true)
            mainWindow.setFrameAutosaveName(PrefKey.windowFrame)
        }

        menuMiniModeItem.state = isMiniMode ? .on : .off
        let flag = isMiniMode ? "true" : "false"
        evalJS("window.__attuneNativeAction && window.__attuneNativeAction('miniMode', {active:\(flag)})")
    }

    // MARK: - macOS Hardware Media Keys & Control Center Now Playing

    private func setupSystemMediaKeys() {
        let cc = MPRemoteCommandCenter.shared()
        cc.playCommand.isEnabled = true
        cc.playCommand.addTarget { [weak self] _ in
            Task { @MainActor in self?.sendNativeActionToJS("play") }
            return .success
        }
        cc.pauseCommand.isEnabled = true
        cc.pauseCommand.addTarget { [weak self] _ in
            Task { @MainActor in self?.sendNativeActionToJS("pause") }
            return .success
        }
        cc.togglePlayPauseCommand.isEnabled = true
        cc.togglePlayPauseCommand.addTarget { [weak self] _ in
            Task { @MainActor in self?.sendNativeActionToJS("togglePlay") }
            return .success
        }
        cc.nextTrackCommand.isEnabled = true
        cc.nextTrackCommand.addTarget { [weak self] _ in
            Task { @MainActor in self?.sendNativeActionToJS("next") }
            return .success
        }
        cc.previousTrackCommand.isEnabled = true
        cc.previousTrackCommand.addTarget { [weak self] _ in
            Task { @MainActor in self?.sendNativeActionToJS("prev") }
            return .success
        }
        cc.changePlaybackPositionCommand.isEnabled = true
        cc.changePlaybackPositionCommand.addTarget { [weak self] event in
            if let posEv = event as? MPChangePlaybackPositionCommandEvent {
                let sec = posEv.positionTime
                Task { @MainActor in
                    self?.evalJS("window.__attuneNativeAction && window.__attuneNativeAction('seekTo', {time:\(sec)})")
                }
                return .success
            }
            return .commandFailed
        }
    }

    private func updateNowPlayingInfo(
        title: String, artist: String, album: String,
        duration: Double, elapsed: Double, playing: Bool, rate: Double, coverUrl: String
    ) {
        let center = MPNowPlayingInfoCenter.default()
        if title.isEmpty {
            center.nowPlayingInfo = nil
            center.playbackState = .stopped
            return
        }
        var info: [String: Any] = [
            MPMediaItemPropertyTitle: title,
            MPMediaItemPropertyArtist: artist,
            MPMediaItemPropertyAlbumTitle: album.isEmpty ? "Attune" : album,
            MPNowPlayingInfoPropertyElapsedPlaybackTime: elapsed,
            MPNowPlayingInfoPropertyPlaybackRate: playing ? rate : 0.0,
        ]
        if duration > 0 && duration.isFinite {
            info[MPMediaItemPropertyPlaybackDuration] = duration
        }
        if let art = cachedArtwork, coverUrl == lastArtworkURL {
            info[MPMediaItemPropertyArtwork] = art
        }
        center.nowPlayingInfo = info
        center.playbackState = playing ? .playing : .paused

        if !coverUrl.isEmpty && coverUrl != lastArtworkURL {
            lastArtworkURL = coverUrl
            cachedArtwork = nil
            let fullURLString = coverUrl.hasPrefix("http") ? coverUrl : "\(baseURLString)\(coverUrl)"
            if let url = URL(string: fullURLString) {
                Task { @MainActor [weak self] in
                    guard let (data, _) = try? await URLSession.shared.data(from: url),
                          let img = NSImage(data: data) else { return }
                    let art = MPMediaItemArtwork(boundsSize: img.size) { _ in img }
                    guard let s = self, s.lastArtworkURL == coverUrl else { return }
                    s.cachedArtwork = art
                    s.cachedCoverImage = img
                    s.statusCardVC?.updateTrack(title: s.lastTrackTitle, artist: s.lastTrackArtist, playing: s.lastTrackPlaying, cover: img)
                    var cur = MPNowPlayingInfoCenter.default().nowPlayingInfo ?? [:]
                    cur[MPMediaItemPropertyArtwork] = art
                    MPNowPlayingInfoCenter.default().nowPlayingInfo = cur
                }
            }
        }
    }

    // MARK: - Desktop Lyrics, Menu Bar & Main Menu

    private func setupDesktopLyrics() {
        lyricsPanel = DesktopLyricsPanel()
        lyricsPanel.onAction = { [weak self] action in
            if action == "openDesktopLyricsPrefs" {
                self?.showMainWindow()
                if self?.isMiniMode == true { self?.setMiniPlayerMode(false) }
            }
            self?.sendNativeActionToJS(action)
        }
        lyricsPanel.onStateChanged = { [weak self] in self?.syncLyricsStateEverywhere() }

        let ud = UserDefaults.standard
        let defaultVisible = ud.object(forKey: PrefKey.lyricsVisible) == nil ? true : ud.bool(forKey: PrefKey.lyricsVisible)
        let locked = ud.bool(forKey: PrefKey.lyricsLocked)
        lyricsPanel.setLocked(locked)
        lyricsPanel.setVisibleState(defaultVisible)
    }

    private func setupStatusBar() {
        statusItem = NSStatusBar.system.statusItem(withLength: NSStatusItem.squareLength)
        if let btn = statusItem.button {
            let img = NSImage(systemSymbolName: "music.note", accessibilityDescription: "Attune")
            img?.isTemplate = true
            btn.image = img
            btn.toolTip = "Attune · 知音（点击打开控制卡片）"
            btn.target = self
            btn.action = #selector(toggleStatusPopover(_:))
        }

        statusCardVC = StatusBarCardController()
        statusCardVC.onAction = { [weak self] act in
            guard let self = self else { return }
            switch act {
            case "prev": self.menuPrev()
            case "togglePlay": self.menuTogglePlay()
            case "next": self.menuNext()
            case "toggleDesktopLyrics": self.menuToggleDesktopLyrics()
            case "toggleDesktopLyricsLock": self.menuToggleLyricsLock()
            case "toggleKaraoke": self.menuToggleKaraoke()
            case "toggleMiniMode": self.statusPopover.performClose(nil); self.menuToggleMiniMode()
            case "resetLyricsPos": self.menuResetLyricsPos()
            case "showMainWindow": self.statusPopover.performClose(nil); self.menuShowMainWindow()
            case "openPrefs": self.statusPopover.performClose(nil); self.menuOpenPrefs()
            case "quitApp": self.statusPopover.performClose(nil); self.menuQuitApp()
            default: break
            }
        }

        statusPopover = NSPopover()
        statusPopover.contentSize = NSSize(width: 292, height: 256)
        statusPopover.behavior = .transient
        statusPopover.animates = true
        statusPopover.contentViewController = statusCardVC
        _ = statusCardVC.view // Force view creation so updates apply immediately
        syncLyricsMenuStates()
    }

    @objc private func toggleStatusPopover(_ sender: AnyObject?) {
        guard let btn = statusItem.button else { return }
        if statusPopover.isShown {
            statusPopover.performClose(sender)
        } else {
            syncLyricsMenuStates()
            statusCardVC.updateTrack(title: lastTrackTitle, artist: lastTrackArtist, playing: lastTrackPlaying, cover: cachedCoverImage)
            statusPopover.show(relativeTo: btn.bounds, of: btn, preferredEdge: .minY)
            statusPopover.contentViewController?.view.window?.makeKey()
        }
    }

    private func setupAppMainMenu() {
        let mainMenu = NSMenu()

        let appItem = NSMenuItem()
        let appMenu = NSMenu(title: "Attune")
        let prefItem = NSMenuItem(title: "偏好设置…", action: #selector(menuOpenPrefs), keyEquivalent: ",")
        prefItem.target = self
        appMenu.addItem(prefItem)
        let updateItem = NSMenuItem(title: "检查更新…", action: #selector(menuCheckUpdate), keyEquivalent: "")
        updateItem.target = self
        appMenu.addItem(updateItem)
        appMenu.addItem(.separator())
        appMenu.addItem(NSMenuItem(title: "隐藏 Attune", action: #selector(NSApplication.hide(_:)), keyEquivalent: "h"))
        appMenu.addItem(.separator())
        let quitItem = NSMenuItem(title: "退出 Attune", action: #selector(menuQuitApp), keyEquivalent: "q")
        quitItem.target = self
        appMenu.addItem(quitItem)
        appItem.submenu = appMenu
        mainMenu.addItem(appItem)

        let editItem = NSMenuItem()
        let editMenu = NSMenu(title: "编辑")
        editMenu.addItem(NSMenuItem(title: "撤销", action: Selector(("undo:")), keyEquivalent: "z"))
        editMenu.addItem(NSMenuItem(title: "重做", action: Selector(("redo:")), keyEquivalent: "Z"))
        editMenu.addItem(.separator())
        editMenu.addItem(NSMenuItem(title: "剪切", action: #selector(NSText.cut(_:)), keyEquivalent: "x"))
        editMenu.addItem(NSMenuItem(title: "拷贝", action: #selector(NSText.copy(_:)), keyEquivalent: "c"))
        editMenu.addItem(NSMenuItem(title: "粘贴", action: #selector(NSText.paste(_:)), keyEquivalent: "v"))
        editMenu.addItem(NSMenuItem(title: "全选", action: #selector(NSText.selectAll(_:)), keyEquivalent: "a"))
        editMenu.addItem(.separator())
        let findI = NSMenuItem(title: "搜索音乐…", action: #selector(menuFocusSearch), keyEquivalent: "f")
        findI.target = self
        editMenu.addItem(findI)
        editItem.submenu = editMenu
        mainMenu.addItem(editItem)

        let ctrlItem = NSMenuItem()
        let ctrlMenu = NSMenu(title: "播放")
        let playI = NSMenuItem(title: "播放 / 暂停", action: #selector(menuTogglePlay), keyEquivalent: "")
        playI.target = self
        let prevI = NSMenuItem(title: "上一首", action: #selector(menuPrev), keyEquivalent: "")
        prevI.target = self
        let nextI = NSMenuItem(title: "下一首", action: #selector(menuNext), keyEquivalent: "")
        nextI.target = self
        let miniI = NSMenuItem(title: "切换迷你播放器", action: #selector(menuToggleMiniMode), keyEquivalent: "m")
        miniI.keyEquivalentModifierMask = [.command, .shift]
        miniI.target = self
        let lrcI = NSMenuItem(title: "显示 / 隐藏桌面歌词", action: #selector(menuToggleDesktopLyrics), keyEquivalent: "d")
        lrcI.keyEquivalentModifierMask = [.command, .shift]
        lrcI.target = self
        let reloadI = NSMenuItem(title: "重新加载界面", action: #selector(menuReloadWeb), keyEquivalent: "r")
        reloadI.target = self
        [playI, prevI, nextI, .separator(), miniI, lrcI, .separator(), reloadI].forEach { ctrlMenu.addItem($0) }
        ctrlItem.submenu = ctrlMenu
        mainMenu.addItem(ctrlItem)

        let winItem = NSMenuItem()
        let winMenu = NSMenu(title: "窗口")
        winMenu.addItem(NSMenuItem(title: "关闭窗口（后台继续播放）", action: #selector(NSWindow.performClose(_:)), keyEquivalent: "w"))
        winMenu.addItem(NSMenuItem(title: "最小化", action: #selector(NSWindow.performMiniaturize(_:)), keyEquivalent: "m"))
        winItem.submenu = winMenu
        mainMenu.addItem(winItem)

        NSApp.mainMenu = mainMenu
    }

    // MARK: - Backend Engine Lifecycle

    private func loadBootSplashHTML() {
        let darkThemes: Set<String> = ["dark", "cosmos", "quantum", "aurora", "sunset", "kyoto", "vinyl_noir", "cyber_neon", "starlight_gold", "lagoon", "iris"]
        let isDark = darkThemes.contains(currentThemeSetting) || (currentThemeSetting == "system" && systemPrefersDark())
        let lightMap: [String: String] = [
            "jade_tide": "#E5F4EE", "silk_dawn": "#FFF2E7", "paper": "#FAF7F2", "mist_blue": "#F0F6FF", "sakura_glass": "#FFF4F7",
            "mint_dew": "#EFFAF6", "lavender_frost": "#F5F3FF",
        ]
        let bg = isDark ? "#1C1C1E" : (lightMap[currentThemeSetting] ?? "#FFFFFF")
        let fg = isDark ? "#F2F2F7" : "#1D1D1F"
        let sub = isDark ? "#8E8E93" : "#6E6E73"
        let html = """
        <!DOCTYPE html><html><head><meta charset="utf-8"><style>
        html,body{margin:0;height:100%;background:\(bg);color:\(fg);
        font-family:-apple-system,BlinkMacSystemFont,'SF Pro Display','PingFang SC',sans-serif;
        display:grid;place-items:center;-webkit-font-smoothing:antialiased;user-select:none}
        .box{display:flex;flex-direction:column;align-items:center;gap:12px}
        .dot{width:24px;height:24px;border:2px solid rgba(128,128,128,.22);border-top-color:#5E5CE6;
        border-radius:50%;animation:sp .7s linear infinite}
        @keyframes sp{to{transform:rotate(360deg)}}
        h1{margin:0;font-size:19px;font-weight:700;letter-spacing:-.2px}
        p{margin:0;font-size:12.5px;color:\(sub)}
        </style></head><body><div class="box">
        <div class="dot"></div><h1>Attune · 知音</h1><p>Attune: music that understands you. 正在唤醒本地音源…</p>
        </div></body></html>
        """
        webView.loadHTMLString(html, baseURL: nil)
    }

    private func loadBootErrorHTML(reason: String) {
        let logTail = readBackendLogTail()
        let escReason = reason
            .replacingOccurrences(of: "&", with: "&amp;")
            .replacingOccurrences(of: "<", with: "&lt;")
            .replacingOccurrences(of: ">", with: "&gt;")
        let escLog = logTail
            .replacingOccurrences(of: "&", with: "&amp;")
            .replacingOccurrences(of: "<", with: "&lt;")
            .replacingOccurrences(of: ">", with: "&gt;")
        let html = """
        <!DOCTYPE html><html><head><meta charset="utf-8"><style>
        html,body{margin:0;height:100%;background:#1C1C1E;color:#F2F2F7;
        font-family:-apple-system,BlinkMacSystemFont,'SF Pro Display','PingFang SC',sans-serif;
        display:grid;place-items:center;padding:24px;box-sizing:border-box}
        .card{max-width:520px;width:100%;background:rgba(44,44,50,.76);border:1px solid rgba(255,255,255,.12);
        border-radius:18px;padding:22px 24px;box-shadow:0 18px 48px rgba(0,0,0,.4)}
        h1{margin:0 0 8px;font-size:18px}
        p{margin:0 0 12px;font-size:13px;line-height:1.6;color:rgba(255,255,255,.78)}
        pre{margin:0 0 16px;padding:10px 12px;border-radius:10px;background:rgba(0,0,0,.38);
        font-size:11px;line-height:1.45;color:#FCA5A5;max-height:140px;overflow:auto;white-space:pre-wrap;word-break:break-all}
        button{background:#5E5CE6;color:#fff;border:none;border-radius:10px;padding:9px 18px;
        font-size:13px;font-weight:600;cursor:pointer}
        button:hover{filter:brightness(1.08)}
        </style></head><body><div class="card">
        <h1>Attune · 知音 后端启动遇到问题</h1>
        <p>\(escReason)</p>
        \(escLog.isEmpty ? "" : "<pre>\(escLog)</pre>")
        <button onclick="window.webkit && window.webkit.messageHandlers.attune.postMessage({type:'retryBoot'})">重试启动</button>
        </div></body></html>
        """
        webView.loadHTMLString(html, baseURL: nil)
    }

    private func readBackendLogTail() -> String {
        let logPath = "\(kUserDataDir)/attune_native.log"
        guard let txt = try? String(contentsOfFile: logPath, encoding: .utf8) else { return "" }
        let lines = txt.split(separator: "\n", omittingEmptySubsequences: true)
        return lines.suffix(10).joined(separator: "\n")
    }

    private func isPortAvailable(_ port: Int) -> Bool {
        let fd = Darwin.socket(AF_INET, SOCK_STREAM, 0)
        guard fd >= 0 else { return false }
        defer { Darwin.close(fd) }
        var reuse: Int32 = 1
        Darwin.setsockopt(fd, SOL_SOCKET, SO_REUSEADDR, &reuse, socklen_t(MemoryLayout<Int32>.size))
        var addr = sockaddr_in()
        addr.sin_len = UInt8(MemoryLayout<sockaddr_in>.size)
        addr.sin_family = sa_family_t(AF_INET)
        addr.sin_port = in_port_t(port).bigEndian
        addr.sin_addr = in_addr(s_addr: inet_addr("127.0.0.1"))
        let res = withUnsafePointer(to: &addr) {
            $0.withMemoryRebound(to: sockaddr.self, capacity: 1) {
                Darwin.bind(fd, $0, socklen_t(MemoryLayout<sockaddr_in>.size))
            }
        }
        return res == 0
    }

    private func pickAvailablePort() -> Int {
        for p in kDefaultPort..<(kDefaultPort + 30) {
            if isPortAvailable(p) { return p }
        }
        return kDefaultPort
    }

    private func isBackendHealthy(port: Int? = nil) async -> Bool {
        let p = port ?? activePort
        guard let url = URL(string: "http://127.0.0.1:\(p)/api/health") else { return false }
        var req = URLRequest(url: url)
        req.timeoutInterval = 0.8
        do {
            let (data, resp) = try await URLSession.shared.data(for: req)
            guard let http = resp as? HTTPURLResponse, http.statusCode == 200 else { return false }
            let txt = String(data: data, encoding: .utf8) ?? ""
            return txt.contains("\"Attune\"") || txt.contains("\"ok\":true")
        } catch {
            return false
        }
    }

    @discardableResult
    private func spawnBackendProcess() -> Bool {
        let fm = FileManager.default
        try? fm.createDirectory(atPath: kUserDataDir, withIntermediateDirectories: true)
        let logPath = "\(kUserDataDir)/attune_native.log"
        if !fm.fileExists(atPath: logPath) { fm.createFile(atPath: logPath, contents: nil) }
        let logHandle = FileHandle(forWritingAtPath: logPath)
        logHandle?.seekToEndOfFile()

        let proc = Process()
        let bundledBackend = (Bundle.main.resourcePath ?? "") + "/backend/attune-backend"

        if fm.isExecutableFile(atPath: bundledBackend) {
            // Standalone zero-dependency embedded backend inside Attune.app!
            proc.executableURL = URL(fileURLWithPath: bundledBackend)
            proc.arguments = []
            proc.currentDirectoryURL = URL(fileURLWithPath: kUserDataDir)
        } else {
            // Local developer source checkout fallback
            let repoRoot = ProcessInfo.processInfo.environment["ATTUNE_HOME"] ?? kDefaultRepoRoot
            let pythonBin = "\(repoRoot)/.venv/bin/python"
            let runScript = "\(repoRoot)/run.py"
            guard fm.fileExists(atPath: runScript) else {
                lastBackendError = "未找到内置后端程序（attune-backend），也未找到源码目录。请重新下载最新版完整 DMG 安装包。"
                return false
            }
            proc.executableURL = URL(fileURLWithPath: fm.fileExists(atPath: pythonBin) ? pythonBin : "/usr/bin/env")
            proc.arguments = fm.fileExists(atPath: pythonBin) ? [runScript] : ["python3", runScript]
            proc.currentDirectoryURL = URL(fileURLWithPath: repoRoot)
        }

        var env = ProcessInfo.processInfo.environment
        env.removeValue(forKey: "PYTHONPATH")
        env.removeValue(forKey: "PYTHONHOME")
        let basePath = env["PATH"] ?? "/usr/bin:/bin"
        env["PATH"] = "/opt/homebrew/bin:/usr/local/bin:\(basePath)"
        env["HOST"] = env["ATTUNE_LOCAL_ONLY"] == "1" ? "127.0.0.1" : "0.0.0.0"
        env["PORT"] = String(activePort)
        env["PYTHONUNBUFFERED"] = "1"
        proc.environment = env

        if let lh = logHandle {
            proc.standardOutput = lh
            proc.standardError = lh
        }
        proc.terminationHandler = { [weak self] p in
            Task { @MainActor in
                guard let s = self, !s.isQuitting else { return }
                s.backendCrashCount += 1
                if s.backendCrashCount > 3 {
                    s.lastBackendError = "本地音源引擎连续退出（状态码 \(p.terminationStatus)）。"
                    return
                }
                try? await Task.sleep(nanoseconds: 1_200_000_000)
                guard !s.isQuitting else { return }
                if !(await s.isBackendHealthy()) {
                    s.spawnBackendProcess()
                }
            }
        }
        do {
            try proc.run()
            managedBackend = proc
            lastBackendError = ""
            return true
        } catch {
            lastBackendError = "启动本地后端进程失败：\(error.localizedDescription)"
            NSLog("Attune failed to start backend: \(error)")
            return false
        }
    }

    private func ensureBackendAndLoad() async {
        backendCrashCount = 0
        lastBackendError = ""
        activePort = kDefaultPort
        if !(await isBackendHealthy(port: kDefaultPort)) {
            if !isPortAvailable(kDefaultPort) {
                activePort = pickAvailablePort()
            }
            if !spawnBackendProcess() {
                loadBootErrorHTML(reason: lastBackendError.isEmpty ? "无法启动本地音源引擎" : lastBackendError)
                return
            }
            for _ in 0..<180 {
                try? await Task.sleep(nanoseconds: 125_000_000)
                if await isBackendHealthy() { break }
                if backendCrashCount > 3 { break }
            }
        }
        if await isBackendHealthy() {
            if let url = URL(string: "\(baseURLString)/") {
                webView.load(URLRequest(url: url))
            }
        } else {
            let msg = lastBackendError.isEmpty
                ? "本地音源服务（端口 \(activePort)）启动超时。若首次打开被 macOS 安全机制拦截，请在终端运行 xattr -cr /Applications/Attune.app 后点击重试。"
                : lastBackendError
            loadBootErrorHTML(reason: msg)
        }
    }

    // MARK: - Appearance & Lyrics State Sync

    private func applyWindowTheme(_ theme: String) {
        currentThemeSetting = theme
        UserDefaults.standard.set(theme, forKey: PrefKey.lastTheme)
        let darkScenic: Set<String> = ["cosmos", "quantum", "aurora", "sunset", "kyoto", "vinyl_noir", "cyber_neon", "starlight_gold", "lagoon", "iris"]
        let lightPastel: Set<String> = ["mist_blue", "sakura_glass", "mint_dew", "lavender_frost", "jade_tide", "silk_dawn"]
        let nativeGlass = isNativeGlassTheme(theme)

        if theme == "system" {
            mainWindow.appearance = nil
            let dark = systemPrefersDark()
            mainWindow.backgroundColor = dark
                ? NSColor(calibratedRed: 0.110, green: 0.110, blue: 0.118, alpha: 1.0)
                : NSColor.white
        } else if theme == "dark" || darkScenic.contains(theme) {
            mainWindow.appearance = NSAppearance(named: .darkAqua)
            mainWindow.backgroundColor = NSColor(calibratedRed: 0.110, green: 0.110, blue: 0.118, alpha: 1.0)
        } else if theme == "paper" {
            mainWindow.appearance = NSAppearance(named: .aqua)
            mainWindow.backgroundColor = NSColor(calibratedRed: 0.980, green: 0.973, blue: 0.957, alpha: 1.0)
        } else if lightPastel.contains(theme) {
            mainWindow.appearance = NSAppearance(named: .aqua)
            mainWindow.backgroundColor = NSColor(calibratedRed: 0.96, green: 0.97, blue: 0.99, alpha: 1.0)
        } else {
            mainWindow.appearance = NSAppearance(named: .aqua)
            mainWindow.backgroundColor = NSColor.white
        }
        sidebarVibrancy.isHidden = !nativeGlass || isMiniMode
        playerVibrancy.isHidden = !isMiniMode || !nativeGlass
    }

    private func evalJS(_ script: String) {
        Task { @MainActor in
            _ = try? await webView.evaluateJavaScript(script)
        }
    }

    private func toggleDesktopLyrics() {
        lyricsPanel.setVisibleState(!lyricsPanel.isVisible)
        syncLyricsStateEverywhere()
    }

    private func toggleDesktopLyricsLock() {
        lyricsPanel.setLocked(!lyricsPanel.isLocked)
        if !lyricsPanel.isVisible { lyricsPanel.setVisibleState(true) }
        syncLyricsStateEverywhere()
    }

    private func syncLyricsMenuStates() {
        menuToggleLyricsItem.state = lyricsPanel.isVisible ? .on : .off
        menuLockLyricsItem.state = lyricsPanel.isLocked ? .on : .off
        menuKaraokeItem.state = lyricsPanel.karaokeEnabled ? .on : .off
        menuAutoFadeItem.state = lyricsPanel.autoFadeOnPause ? .on : .off
        menuMiniModeItem.state = isMiniMode ? .on : .off
        statusCardVC?.updateToggles(
            lyricsOn: lyricsPanel.isVisible,
            locked: lyricsPanel.isLocked,
            karaoke: lyricsPanel.karaokeEnabled,
            mini: isMiniMode
        )
    }

    private func syncLyricsStateEverywhere() {
        syncLyricsMenuStates()
        let payload = """
        {visible:\(lyricsPanel.isVisible),locked:\(lyricsPanel.isLocked),layout:'\(lyricsPanel.layoutMode)',lineSpacing:\(Int(round(lyricsPanel.lineSpacing))),subScale:\(Int(round(lyricsPanel.subScale * 100))),fontFamily:'\(lyricsPanel.fontFamily)',fontWeight:'\(lyricsPanel.fontWeight)',alignment:'\(lyricsPanel.textAlign)',strokeLevel:'\(lyricsPanel.strokeLevel)',color:'\(lyricsPanel.colorId)',karaoke:\(lyricsPanel.karaokeEnabled),autoFade:\(lyricsPanel.autoFadeOnPause),fontSize:\(Int(lyricsPanel.lyricFontSize)),opacity:\(Int(round(lyricsPanel.lyricOpacity * 100))),appIcon:'\(currentIconId)'}
        """
        evalJS("window.__attuneNativeAction && window.__attuneNativeAction('desktopLyricsState', \(payload))")
    }

    private func sendNativeActionToJS(_ action: String) {
        let safe = action.replacingOccurrences(of: "'", with: "")
        evalJS("window.__attuneNativeAction && window.__attuneNativeAction('\(safe)')")
    }

    private func showMainWindow() {
        if mainWindow.isMiniaturized { mainWindow.deminiaturize(nil) }
        mainWindow.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
    }

    // MARK: - Menu Actions

    @objc private func menuTogglePlay() { sendNativeActionToJS("togglePlay") }
    @objc private func menuPrev() { sendNativeActionToJS("prev") }
    @objc private func menuNext() { sendNativeActionToJS("next") }
    @objc private func menuToggleMiniMode() { showMainWindow(); setMiniPlayerMode(!isMiniMode) }
    @objc private func menuToggleDesktopLyrics() { toggleDesktopLyrics() }
    @objc private func menuToggleKaraoke() { lyricsPanel.setKaraoke(!lyricsPanel.karaokeEnabled) }
    @objc private func menuToggleAutoFade() { lyricsPanel.setAutoFadeOnPause(!lyricsPanel.autoFadeOnPause) }
    @objc private func menuToggleLyricsLock() { toggleDesktopLyricsLock() }
    @objc private func menuResetLyricsPos() {
        if !lyricsPanel.isVisible { lyricsPanel.setVisibleState(true) }
        lyricsPanel.resetPosition(animated: true)
        syncLyricsStateEverywhere()
    }
    @objc private func menuShowMainWindow() { showMainWindow(); if isMiniMode { setMiniPlayerMode(false) } }
    @objc private func menuFocusSearch() { showMainWindow(); if isMiniMode { setMiniPlayerMode(false) }; sendNativeActionToJS("focusSearch") }
    @objc private func menuOpenPrefs() { showMainWindow(); if isMiniMode { setMiniPlayerMode(false) }; sendNativeActionToJS("openPrefs") }
    @objc private func menuCheckUpdate() { showMainWindow(); if isMiniMode { setMiniPlayerMode(false) }; sendNativeActionToJS("checkUpdate") }
    @objc private func menuReloadWeb() { if let url = URL(string: "\(baseURLString)/") { webView.load(URLRequest(url: url)) } }
    @objc private func menuQuitApp() { isQuitting = true; NSApp.terminate(nil) }

    // MARK: - WKScriptMessageHandler (JS -> Native Swift)

    // The native picker is separate from the app background setting. Never accept a
    // filesystem path or a remote URL from web content.
    private func handleWallpaper(_ message: WKScriptMessage, _ body: [String: Any]) {
        let origin = message.frameInfo.securityOrigin
        guard message.frameInfo.isMainFrame, origin.host == "127.0.0.1",
              origin.protocol == "http", origin.port == activePort else { return }
        let finish: (String) -> Void = { [weak self] result in
            self?.evalJS("window.attunePhotoResult?.('\\(result)')")
        }
        guard let base64 = body["data"] as? String, base64.utf8.count <= 16 * 1024 * 1024,
              let data = Data(base64Encoded: base64), let format = WallpaperFormat(data: data),
              let desktop = body["desktop"] as? Bool else {
            finish("error")
            return
        }
        if !desktop {
            let picker = NSSavePanel()
            let name = (body["filename"] as? String ?? "Attune") as NSString
            picker.nameFieldStringValue = (name.lastPathComponent as NSString).deletingPathExtension + "." + format.rawValue
            picker.allowedContentTypes = [format.contentType]
            picker.allowsOtherFileTypes = false
            picker.directoryURL = FileManager.default.urls(for: .downloadsDirectory, in: .userDomainMask).first
            picker.beginSheetModal(for: mainWindow) { response in
                guard response == .OK, let destination = picker.url else { finish("cancel"); return }
                guard format.accepts(destination.pathExtension) else { finish("error"); return }
                do {
                    try data.write(to: destination, options: .atomic)
                    finish("ok")
                } catch { finish("error") }
            }
            return
        }
        let alert = NSAlert()
        alert.messageText = "将这张图片设为 Mac 桌面壁纸？"
        alert.informativeText = "仅更换当前窗口所在显示器的桌面。知音的应用背景不会改变。"
        alert.addButton(withTitle: "设置壁纸")
        alert.addButton(withTitle: "取消").keyEquivalent = "\\u{1b}"
        alert.beginSheetModal(for: mainWindow) { [weak self] response in
            guard response == .alertFirstButtonReturn else { finish("cancel"); return }
            guard let screen = self?.mainWindow.screen ?? NSScreen.main else { finish("error"); return }
            do {
                let directory = try FileManager.default.url(for: .applicationSupportDirectory, in: .userDomainMask,
                                                            appropriateFor: nil, create: true)
                    .appendingPathComponent("Attune/Wallpapers", isDirectory: true)
                try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
                let url = directory.appendingPathComponent(UUID().uuidString).appendingPathExtension(format.rawValue)
                try data.write(to: url, options: .atomic)
                do {
                    try NSWorkspace.shared.setDesktopImageURL(url, for: screen, options: [:])
                    finish("ok")
                } catch {
                    try? FileManager.default.removeItem(at: url)
                    finish("error")
                }
            } catch { finish("error") }
        }
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.name == "attune", let body = message.body as? [String: Any],
              let type = body["type"] as? String else { return }

        switch type {
        case "titlebar":
            guard message.frameInfo.isMainFrame, message.webView === webView,
                  let width = body["width"] as? Double, width > 0,
                  let start = body["start"] as? Double, let end = body["end"] as? Double,
                  let sidebar = body["sidebar"] as? Double, let depth = body["depth"] as? Double
            else { return }
            let factor = webView.bounds.width / width
            let edge = min(320, max(74, sidebar * factor))
            sidebarDragView.regions = [NSRect(x: 74, y: 0, width: edge - 74, height: 36)]
            topEdgeDragView.regions = [
                NSRect(x: edge, y: 0, width: max(0, webView.bounds.width - edge), height: 9),
                NSRect(x: start * factor, y: 0, width: max(0, (end-start)*factor), height: min(66, max(0, depth*factor)))
            ]
        case "wallpaper":
            handleWallpaper(message, body)
        case "retryBoot":
            if let proc = managedBackend, proc.isRunning { proc.terminate() }
            managedBackend = nil
            loadBootSplashHTML()
            Task { @MainActor in await ensureBackendAndLoad() }
        case "ready":
            if let theme = body["theme"] as? String { applyWindowTheme(theme) }
            syncLyricsStateEverywhere()
        case "theme":
            if let theme = body["theme"] as? String { applyWindowTheme(theme) }
        case "setAppIcon":
            if let iconId = body["iconId"] as? String {
                applyAppIcon(iconId, persistToBundle: true)
                syncLyricsStateEverywhere()
            }
        case "coverColor":
            if let r = body["r"] as? Double, let g = body["g"] as? Double, let b = body["b"] as? Double {
                lyricsPanel.updateCoverColor(r: CGFloat(r) / 255.0, g: CGFloat(g) / 255.0, b: CGFloat(b) / 255.0)
            }
        case "lyric":
            let main = body["main"] as? String ?? ""
            let sub = body["sub"] as? String ?? ""
            let title = body["title"] as? String ?? ""
            let artist = body["artist"] as? String ?? ""
            let album = body["album"] as? String ?? ""
            let playing = body["playing"] as? Bool ?? false
            let lineStart = body["lineStart"] as? Double
            let lineEnd = body["lineEnd"] as? Double
            let currentTime = body["currentTime"] as? Double
            let duration = body["duration"] as? Double ?? 0
            let rate = body["rate"] as? Double ?? 1.0
            let coverUrl = body["coverUrl"] as? String ?? ""

            lyricsPanel.updateLyric(
                main: main, sub: sub, playing: playing,
                lineStart: lineStart, lineEnd: lineEnd, currentTime: currentTime, rate: rate
            )
            updateNowPlayingInfo(
                title: title, artist: artist, album: album,
                duration: duration, elapsed: currentTime ?? 0,
                playing: playing, rate: rate, coverUrl: coverUrl
            )
            lastTrackTitle = title
            lastTrackArtist = artist
            lastTrackPlaying = playing
            menuNowPlayingItem.title = title.isEmpty ? "Attune 知音 · 未在播放" : "\(playing ? "正在播放：" : "已暂停：")\(title) — \(artist)"
            menuPlayPauseItem.title = playing ? "暂停" : "播放"
            statusCardVC?.updateTrack(title: title, artist: artist, playing: playing, cover: cachedCoverImage)
        case "toggleMiniMode":
            setMiniPlayerMode(!isMiniMode)
        case "toggleDesktopLyrics":
            toggleDesktopLyrics()
        case "toggleDesktopLyricsLock":
            toggleDesktopLyricsLock()
        case "resetDesktopLyricsPos":
            menuResetLyricsPos()
        case "setDesktopLyricsLayout":
            if let m = body["layout"] as? String { lyricsPanel.setLayout(m) }
        case "setDesktopLyricsLineSpacing":
            if let sp = body["lineSpacing"] as? Double { lyricsPanel.setLineSpacing(CGFloat(sp)) }
        case "setDesktopLyricsSubScale":
            if let sc = body["subScale"] as? Double { lyricsPanel.setSubScale(CGFloat(sc)) }
        case "setDesktopLyricsFontFamily":
            if let f = body["fontFamily"] as? String { lyricsPanel.setFontFamily(f) }
        case "setDesktopLyricsFontWeight":
            if let w = body["fontWeight"] as? String { lyricsPanel.setFontWeight(w) }
        case "setDesktopLyricsAlignment":
            if let a = body["alignment"] as? String { lyricsPanel.setAlignment(a) }
        case "setDesktopLyricsStroke":
            if let s = body["strokeLevel"] as? String { lyricsPanel.setStrokeLevel(s) }
        case "setDesktopLyricsColor":
            if let c = body["color"] as? String { lyricsPanel.setColor(c) }
        case "toggleDesktopLyricsKaraoke":
            lyricsPanel.setKaraoke(!lyricsPanel.karaokeEnabled)
        case "toggleDesktopLyricsAutoFade":
            lyricsPanel.setAutoFadeOnPause(!lyricsPanel.autoFadeOnPause)
        case "setDesktopLyricsOpacity":
            if let op = body["opacity"] as? Double { lyricsPanel.setOpacity(CGFloat(op) / 100.0) }
        case "setDesktopLyricsFontSize":
            if let sz = body["fontSize"] as? Double { lyricsPanel.setFontSize(CGFloat(sz)) }
        case "adjustDesktopLyricsFont":
            if let delta = body["delta"] as? Double { lyricsPanel.adjustFontSize(delta: CGFloat(delta)) }
        case "pickDownloadFolder":
            let startPath = (body["currentDir"] as? String) ?? ""
            pickCustomDownloadFolder(initialPath: startPath)
        default:
            break
        }
    }

    private func pickCustomDownloadFolder(initialPath: String) {
        let panel = NSOpenPanel()
        panel.canChooseFiles = false
        panel.canChooseDirectories = true
        panel.canCreateDirectories = true
        panel.allowsMultipleSelection = false
        panel.treatsFilePackagesAsDirectories = false
        panel.prompt = "选择此目录"
        panel.title = "选择 Attune 下载与离线曲库目录"
        panel.message = "可选择任意本机文件夹、外接移动硬盘或已挂载的 NAS 共享目录（/Volumes/...）"
        let expanded = (initialPath as NSString).expandingTildeInPath
        if !expanded.isEmpty, FileManager.default.fileExists(atPath: expanded) {
            panel.directoryURL = URL(fileURLWithPath: expanded, isDirectory: true)
        } else {
            panel.directoryURL = FileManager.default.urls(for: .musicDirectory, in: .userDomainMask).first
        }
        panel.beginSheetModal(for: mainWindow) { [weak self] resp in
            guard let self = self else { return }
            if resp == .OK, let picked = panel.url?.path {
                if let data = try? JSONEncoder().encode(picked),
                   let jsStr = String(data: data, encoding: .utf8) {
                    self.evalJS("window.__attuneOnPickedFolder && window.__attuneOnPickedFolder(\(jsStr))")
                }
            } else {
                self.evalJS("window.__attuneOnPickedFolder && window.__attuneOnPickedFolder(null)")
            }
        }
    }

    // MARK: - WKNavigationDelegate, Downloads & WKUIDelegate

    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping @MainActor (WKNavigationActionPolicy) -> Void) {
        guard let url = navigationAction.request.url else { decisionHandler(.allow); return }
        if url.scheme == "http" || url.scheme == "https" {
            let host = url.host ?? ""
            if host != "127.0.0.1" && host != "localhost" {
                NSWorkspace.shared.open(url)
                decisionHandler(.cancel)
                return
            }
        }
        decisionHandler(.allow)
    }

    func webView(_ webView: WKWebView, decidePolicyFor navigationResponse: WKNavigationResponse, decisionHandler: @escaping @MainActor (WKNavigationResponsePolicy) -> Void) {
        if let http = navigationResponse.response as? HTTPURLResponse,
           let disp = http.value(forHTTPHeaderField: "Content-Disposition"),
           disp.lowercased().contains("attachment") {
            decisionHandler(.download)
            return
        }
        decisionHandler(navigationResponse.canShowMIMEType ? .allow : .download)
    }

    func webView(_ webView: WKWebView, navigationResponse: WKNavigationResponse, didBecome download: WKDownload) {
        download.delegate = self
    }

    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename: String, completionHandler: @escaping @MainActor (URL?) -> Void) {
        let panel = NSSavePanel()
        panel.nameFieldStringValue = suggestedFilename.isEmpty ? "attune-export.md" : suggestedFilename
        panel.directoryURL = FileManager.default.urls(for: .downloadsDirectory, in: .userDomainMask).first
        panel.beginSheetModal(for: mainWindow) { [weak self] resp in
            if resp == .OK, let dest = panel.url {
                self?.pendingDownloads[ObjectIdentifier(download)] = dest
                completionHandler(dest)
            } else {
                completionHandler(nil)
            }
        }
    }

    func downloadDidFinish(_ download: WKDownload) {
        if let url = pendingDownloads.removeValue(forKey: ObjectIdentifier(download)) {
            NSWorkspace.shared.activateFileViewerSelecting([url])
        }
    }

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping @MainActor () -> Void) {
        let alert = NSAlert()
        alert.messageText = "Attune"
        alert.informativeText = message
        alert.addButton(withTitle: "好")
        alert.beginSheetModal(for: mainWindow) { _ in completionHandler() }
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping @MainActor (Bool) -> Void) {
        let alert = NSAlert()
        alert.messageText = "确认操作"
        alert.informativeText = message
        alert.addButton(withTitle: "确定")
        alert.addButton(withTitle: "取消")
        alert.beginSheetModal(for: mainWindow) { resp in completionHandler(resp == .alertFirstButtonReturn) }
    }

    func webView(_ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String, defaultText: String?, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping @MainActor (String?) -> Void) {
        let alert = NSAlert()
        alert.messageText = prompt
        alert.addButton(withTitle: "确定")
        alert.addButton(withTitle: "取消")
        let input = NSTextField(frame: NSRect(x: 0, y: 0, width: 280, height: 24))
        input.stringValue = defaultText ?? ""
        alert.accessoryView = input
        alert.window.initialFirstResponder = input
        alert.beginSheetModal(for: mainWindow) { resp in
            completionHandler(resp == .alertFirstButtonReturn ? input.stringValue : nil)
        }
    }

    func webView(_ webView: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping @MainActor ([URL]?) -> Void) {
        let panel = NSOpenPanel()
        panel.allowsMultipleSelection = parameters.allowsMultipleSelection
        panel.canChooseDirectories = parameters.allowsDirectories
        panel.canChooseFiles = true
        panel.beginSheetModal(for: mainWindow) { resp in completionHandler(resp == .OK ? panel.urls : nil) }
    }
}

// MARK: - App Entry Point

MainActor.assumeIsolated {
    let app = NSApplication.shared
    app.setActivationPolicy(.regular)
    let delegate = AttuneAppDelegate()
    app.delegate = delegate
    withExtendedLifetime(delegate) {
        app.run()
    }
}
