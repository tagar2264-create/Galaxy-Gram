import SwiftUI
import WebKit
import UIKit

/// Hybrid iOS client: native iOS navigation and safe-area handling around the shared Galaxy web client.
public struct GalaxyAppView: View {
    private let webURL = URL(string: ProcessInfo.processInfo.environment["GALAXY_WEB_URL"] ?? "")
    @State private var selectedTab: GalaxyTab = .chats
    @State private var webView: WKWebView?

    public init() {}

    public var body: some View {
        Group {
            if let webURL, ["https", "http"].contains(webURL.scheme?.lowercased() ?? "") {
                VStack(spacing: 0) {
                    GalaxyWebView(url: webURL, webView: $webView)
                        .background(Color.galaxyBackground)
                    nativeTabBar
                }
                .background(Color.galaxyBackground.ignoresSafeArea())
                .preferredColorScheme(.dark)
            } else {
                setupView
                    .preferredColorScheme(.dark)
            }
        }
        .tint(Color.galaxyAccent)
    }

    private var nativeTabBar: some View {
        HStack(spacing: 0) {
            ForEach(GalaxyTab.allCases) { tab in
                Button {
                    selectedTab = tab
                    navigate(tab)
                } label: {
                    VStack(spacing: 5) {
                        Image(systemName: tab.symbol)
                            .font(.system(size: 19, weight: .semibold))
                        Text(tab.title)
                            .font(.system(size: 10, weight: .semibold))
                    }
                    .foregroundStyle(selectedTab == tab ? Color.galaxyAccent : Color.galaxyMuted)
                    .frame(maxWidth: .infinity)
                    .frame(height: 54)
                    .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .accessibilityLabel(tab.title)
            }
        }
        .padding(.horizontal, 7)
        .padding(.top, 5)
        .background(.ultraThinMaterial)
        .overlay(alignment: .top) { Rectangle().fill(Color.white.opacity(0.08)).frame(height: 1) }
    }

    private var setupView: some View {
        VStack(spacing: 14) {
            Image(systemName: "sparkles")
                .font(.system(size: 44, weight: .medium))
                .foregroundStyle(Color.galaxyAccent)
            Text("Galaxy")
                .font(.system(size: 34, weight: .bold, design: .rounded))
                .foregroundStyle(.white)
            Text("Мобильное приложение готово к подключению.\n\nЗадай переменную окружения GALAXY_WEB_URL с HTTPS-адресом опубликованного Galaxy.")
                .font(.system(size: 14))
                .multilineTextAlignment(.center)
                .foregroundStyle(Color.galaxyMuted)
                .lineSpacing(5)
        }
        .padding(28)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(Color.galaxyBackground.ignoresSafeArea())
    }

    private func navigate(_ tab: GalaxyTab) {
        let script: String
        switch tab {
        case .chats:
            script = "document.querySelector('.sidebar')?.classList.remove('open'); document.querySelector('#messages')?.scrollIntoView({block:'end'})"
        case .groups:
            script = "document.querySelector('[data-tab=groups]')?.click()"
        case .saved:
            script = "document.querySelector('[data-tab=saved]')?.click()"
        case .profile:
            script = "document.querySelector('.profile-row')?.click()"
        }
        webView?.evaluateJavaScript(script, completionHandler: nil)
    }
}

private enum GalaxyTab: String, CaseIterable, Identifiable {
    case chats, groups, saved, profile
    var id: String { rawValue }
    var title: String {
        switch self { case .chats: return "Чаты"; case .groups: return "Группы"; case .saved: return "Избранное"; case .profile: return "Профиль" }
    }
    var symbol: String {
        switch self { case .chats: return "bubble.left.and.bubble.right.fill"; case .groups: return "person.3.fill"; case .saved: return "bookmark.fill"; case .profile: return "person.crop.circle.fill" }
    }
}

private struct GalaxyWebView: UIViewRepresentable {
    let url: URL
    @Binding var webView: WKWebView?

    func makeUIView(context: Context) -> WKWebView {
        let configuration = WKWebViewConfiguration()
        configuration.allowsInlineMediaPlayback = true
        configuration.mediaTypesRequiringUserActionForPlayback = []
        let view = WKWebView(frame: .zero, configuration: configuration)
        view.isOpaque = false
        view.backgroundColor = UIColor(red: 13/255, green: 11/255, blue: 20/255, alpha: 1)
        view.scrollView.backgroundColor = view.backgroundColor
        view.scrollView.contentInsetAdjustmentBehavior = .never
        view.allowsBackForwardNavigationGestures = true
        view.load(URLRequest(url: url, cachePolicy: .useProtocolCachePolicy, timeoutInterval: 30))
        DispatchQueue.main.async { webView = view }
        return view
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}
}

private extension Color {
    static let galaxyBackground = Color(red: 13/255, green: 11/255, blue: 20/255)
    static let galaxyAccent = Color(red: 165/255, green: 129/255, blue: 255/255)
    static let galaxyMuted = Color(red: 143/255, green: 134/255, blue: 158/255)
}
