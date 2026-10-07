import SwiftUI
import UIKit

final class KeyboardViewController: UIInputViewController {
    private let model = KeyboardModel(skin: SkinStore.activeSkin())
    private let feedback = UIImpactFeedbackGenerator(style: .light)

    override func viewDidLoad() {
        super.viewDidLoad()
        let actions = KeyboardActions(
            insert: { [weak self] in self?.textDocumentProxy.insertText($0) },
            delete: { [weak self] in self?.textDocumentProxy.deleteBackward() },
            haptic: { [weak self] in self?.feedback.impactOccurred() },
            nextKeyboard: needsInputModeSwitchKey ? { [weak self] in self?.advanceToNextInputMode() } : nil
        )
        let host = UIHostingController(rootView: KeyboardView(model: model, actions: actions))
        host.view.backgroundColor = .clear
        host.view.translatesAutoresizingMaskIntoConstraints = false
        addChild(host)
        view.addSubview(host.view)
        host.didMove(toParent: self)
        NSLayoutConstraint.activate([
            host.view.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            host.view.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            host.view.topAnchor.constraint(equalTo: view.topAnchor),
            host.view.bottomAnchor.constraint(equalTo: view.bottomAnchor),
        ])
        let height = view.heightAnchor.constraint(equalToConstant: KeyboardView.height)
        height.priority = .defaultHigh
        height.isActive = true
    }

    override func viewWillAppear(_ animated: Bool) {
        super.viewWillAppear(animated)
        let skin = SkinStore.activeSkin()
        if skin != model.skin { model.use(skin) }
        refreshShift()
    }

    override func textDidChange(_ textInput: UITextInput?) {
        refreshShift()
    }

    private func refreshShift() {
        guard model.layer == .letters else { return }
        let before = textDocumentProxy.documentContextBeforeInput ?? ""
        model.shift = before.isEmpty || [". ", "? ", "! ", "\n"].contains { before.hasSuffix($0) }
    }
}
