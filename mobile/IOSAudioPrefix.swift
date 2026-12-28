import Foundation

// Capacitor's general HTTP proxy can collect the whole body into Data before
// handing the response to WebKit. A metadata probe must be able to stop even
// when a server ignores Range. Playback itself still uses the media element.
enum IOSAudioPrefix {
    static let limit = 4096
    private static let session: URLSession = {
        let config = URLSessionConfiguration.ephemeral
        config.httpCookieStorage = nil
        config.urlCredentialStorage = nil
        config.urlCache = nil
        config.timeoutIntervalForRequest = 1.6
        config.timeoutIntervalForResource = 2.2
        config.httpMaximumConnectionsPerHost = 4
        return URLSession(configuration: config)
    }()

    static func read(_ address: String) async throws -> (HTTPURLResponse, Data) {
        guard let url = URL(string: address), let scheme = url.scheme?.lowercased(),
              ["http", "https"].contains(scheme), url.host?.isEmpty == false,
              url.user == nil, url.password == nil else { throw URLError(.badURL) }
        var request = URLRequest(url: url)
        request.setValue("bytes=0-\(limit-1)", forHTTPHeaderField: "Range")
        request.setValue("identity", forHTTPHeaderField: "Accept-Encoding")
        let (bytes, raw) = try await session.bytes(for: request)
        defer { bytes.task.cancel() }
        guard let response = raw as? HTTPURLResponse else { throw URLError(.badServerResponse) }
        guard response.statusCode == 206 || response.statusCode == 200 else { return (response, Data()) }
        if response.statusCode == 206, let range = response.value(forHTTPHeaderField: "Content-Range"),
           !range.lowercased().hasPrefix("bytes 0-") { throw URLError(.badServerResponse) }
        var data = Data(capacity: limit)
        for try await byte in bytes {
            data.append(byte)
            if data.count == limit { break }
        }
        return (response, data)
    }
}
