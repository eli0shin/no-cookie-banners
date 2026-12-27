import SafariServices
import SwiftUI

/// The app's one screen: whether the extension is on, and how to turn it on and allow it everywhere.
/// iOS leaves both to the user, and doesn't tell the app whether every website is allowed.
struct SetupView: View {
    private static let extensionIdentifier = "com.eli0shin.no-cookie-banners.extension"

    @Environment(\.scenePhase) private var scenePhase
    @State private var isEnabled: Bool?

    var body: some View {
        NavigationStack {
            form.navigationTitle("No Cookie Banners")
        }
        .task(id: scenePhase) {
            // The user turns the extension on in Settings, so look again whenever they come back.
            guard scenePhase == .active else { return }
            isEnabled = try? await SFSafariExtensionManager
                .stateOfExtension(withIdentifier: Self.extensionIdentifier).isEnabled
        }
    }

    private var form: some View {
        Form {
            Section {
                status
            } footer: {
                Text("No Cookie Banners gets cookie banners out of the way in Safari, so you never see them.")
            }

            Section {
                step(1, """
                Tap Open Settings below. If Settings opens on its first page, go to \
                Apps › Safari › Extensions › No Cookie Banners.
                """)
                step(2, "Turn on Allow Extension.")
                step(3, "Under Permissions, tap All Websites and choose Allow.")
            } header: {
                Text("Set up")
            } footer: {
                Text("""
                Without step 3, Safari asks about each website, and its cookie banners stay until you allow it. \
                For private tabs, turn on Allow in Private Browsing too.
                """)
            }

            Section {
                Button("Open Settings", action: openSettings)
            }
        }
    }

    @ViewBuilder private var status: some View {
        switch isEnabled {
        case true?:
            Label("The extension is on in Safari", systemImage: "checkmark.circle.fill")
        case false?:
            Label("The extension is off in Safari", systemImage: "exclamationmark.triangle.fill")
                .foregroundStyle(.orange)
        case nil:
            Text("Follow these steps to turn the extension on")
        }
    }

    private func step(_ number: Int, _ text: String) -> some View {
        Label(text, systemImage: "\(number).circle")
    }

    /// Asks for the extension's own page. iOS 27.3's Settings sometimes stays on its first page instead and
    /// reports no error, so step 1 says how to get there.
    private func openSettings() {
        Task {
            try? await SFSafariSettings.openExtensionsSettings(forIdentifiers: [Self.extensionIdentifier])
        }
    }
}
