import Foundation

/// Safari needs a principal class to load the extension. The extension's scripts never message the app,
/// so any request is answered with nothing.
final class SafariWebExtensionHandler: NSObject, NSExtensionRequestHandling {
    func beginRequest(with context: NSExtensionContext) {
        context.completeRequest(returningItems: nil)
    }
}
