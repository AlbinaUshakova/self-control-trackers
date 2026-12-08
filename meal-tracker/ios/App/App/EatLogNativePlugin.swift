import UIKit
import Capacitor

final class EatLogViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(EatLogNativePlugin())
        overrideUserInterfaceStyle = .light
        webView?.isOpaque = false
        webView?.backgroundColor = UIColor(red: 250 / 255, green: 248 / 255, blue: 245 / 255, alpha: 1)
        webView?.scrollView.contentInsetAdjustmentBehavior = .never
    }
}

@objc(EatLogNativePlugin)
public class EatLogNativePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "EatLogNativePlugin"
    public let jsName = "EatLogNative"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "readState", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "writeState", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "shareFile", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "openTemporaryChat", returnType: CAPPluginReturnPromise)
    ]
    private let stateKey = "eatlog.native.state.v1"
    private let allowedKeys: Set<String> = [
        "eatlog_lang", "meal_tracker_meals_v1", "meal_tracker_goals_v1",
        "meal_tracker_welcome_notice_seen_v1", "meal_tracker_update_notice_version_v1"
    ]

    @objc func readState(_ call: CAPPluginCall) {
        let values = UserDefaults.standard.dictionary(forKey: stateKey) as? [String: String]
        call.resolve(["initialized": values != nil, "values": values ?? [:]])
    }

    @objc func writeState(_ call: CAPPluginCall) {
        guard let raw = call.getObject("values"), raw.keys.allSatisfy({ allowedKeys.contains($0) }) else {
            call.reject("Invalid app state")
            return
        }
        var values: [String: String] = [:]
        for (key, value) in raw {
            guard let text = value as? String, text.utf8.count <= 2_000_000 else {
                call.reject("Invalid app state value")
                return
            }
            values[key] = text
        }
        UserDefaults.standard.set(values, forKey: stateKey)
        call.resolve()
    }

    @objc func shareFile(_ call: CAPPluginCall) {
        guard let name = call.getString("fileName"),
              name.range(of: "^[a-zA-Z0-9._-]+\\.(csv|json)$", options: .regularExpression) != nil,
              let content = call.getString("content"), content.utf8.count <= 2_000_000 else {
            call.reject("Invalid export")
            return
        }
        DispatchQueue.main.async {
            guard let controller = self.bridge?.viewController else {
                call.reject("App is not ready")
                return
            }
            do {
                let directory = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString, isDirectory: true)
                try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
                let url = directory.appendingPathComponent(name)
                try Data(content.utf8).write(to: url, options: [.atomic, .completeFileProtection])
                let share = UIActivityViewController(activityItems: [url], applicationActivities: nil)
                share.title = call.getString("title")
                if let popover = share.popoverPresentationController {
                    popover.sourceView = controller.view
                    popover.sourceRect = CGRect(x: controller.view.bounds.midX, y: controller.view.bounds.midY, width: 1, height: 1)
                    popover.permittedArrowDirections = []
                }
                share.completionWithItemsHandler = { _, completed, _, error in
                    try? FileManager.default.removeItem(at: directory)
                    if let error = error { call.reject("Could not share file", nil, error) }
                    else { call.resolve(["completed": completed]) }
                }
                controller.present(share, animated: true)
            } catch {
                call.reject("Could not prepare export", nil, error)
            }
        }
    }

    @objc func openTemporaryChat(_ call: CAPPluginCall) {
        guard let prompt = call.getString("prompt"), !prompt.isEmpty, prompt.utf8.count <= 100_000,
              let url = URL(string: "https://chatgpt.com/?temporary-chat=true") else {
            call.reject("Invalid prompt")
            return
        }
        DispatchQueue.main.async {
            UIPasteboard.general.string = prompt
            UIApplication.shared.open(url, options: [:]) { opened in
                if opened { call.resolve() }
                else { call.reject("Could not open ChatGPT") }
            }
        }
    }
}
