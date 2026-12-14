import SwiftUI
import WebKit
import UIKit

public struct GalaxyAppView: View {
    private let webURL = URL(string: ProcessInfo.processInfo.environment["GALAXY_WEB_URL"] ?? "")
    public init() {}
    public var body: some View {
        ZStack {
            Color(red: 14/255, green: 11/255, blue: 22/255).ignoresSafeArea()
            if let webURL { GalaxyWebView(url: webURL).ignoresSafeArea() }
            else {
                VStack(spacing: 12) {
                    Text("✦ Galaxy").font(.largeTitle.bold()).foregroundStyle(.white)
                    Text("Укажи GALAXY_WEB_URL для опубликованной веб-версии.").foregroundStyle(.white.opacity(0.7)).multilineTextAlignment(.center)
                }.padding()
            }
        }
    }
}

private struct GalaxyWebView: UIViewRepresentable {
    let url: URL
    func makeUIView(context: Context) -> WKWebView {
        let view = WKWebView(frame: .zero); view.load(URLRequest(url: url)); return view
    }
    func updateUIView(_ uiView: WKWebView, context: Context) {}
}
