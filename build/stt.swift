import Foundation
import Speech
import AVFoundation

// KAI's ears. Reads a WAV file path as argv[1], transcribes it on-device with
// Apple's Speech framework, and writes {"text":"..."} or {"error":"..."} as
// JSON on stdout. On-device recognition means nothing leaves the Mac. If speech
// recognition is unavailable or not authorized it exits non-zero and the app
// falls back to typing. Project 5.1.
//
// This binary embeds its own Info.plist (build/stt-info.plist) at link time so
// macOS finds the NSSpeechRecognitionUsageDescription and does not abort it.

func emit(_ d: [String: Any]) {
  if let j = try? JSONSerialization.data(withJSONObject: d) {
    FileHandle.standardOutput.write(j)
  }
}

let args = CommandLine.arguments
guard args.count >= 2 else { emit(["error": "no-file"]); exit(1) }
let url = URL(fileURLWithPath: args[1])
guard FileManager.default.fileExists(atPath: url.path) else { emit(["error": "missing-file"]); exit(1) }

var finished = false
var code: Int32 = 2

func done(_ c: Int32) { code = c; finished = true }

SFSpeechRecognizer.requestAuthorization { status in
  guard status == .authorized else { emit(["error": "not-authorized"]); done(3); return }
  guard let rec = SFSpeechRecognizer(locale: Locale(identifier: "en-US")), rec.isAvailable else {
    emit(["error": "recognizer-unavailable"]); done(4); return
  }
  let req = SFSpeechURLRecognitionRequest(url: url)
  if rec.supportsOnDeviceRecognition { req.requiresOnDeviceRecognition = true }
  req.shouldReportPartialResults = false
  rec.recognitionTask(with: req) { result, error in
    if let error = error {
      emit(["error": "recognize-error: \(error.localizedDescription)"]); done(5); return
    }
    guard let result = result else { return }
    if result.isFinal {
      emit(["text": result.bestTranscription.formattedString])
      done(0)
    }
  }
}

// Pump the main run loop so the Speech callbacks (delivered on the main queue)
// fire, and stop as soon as we have a result, or after 30s.
let deadline = Date().addingTimeInterval(30)
while !finished && Date() < deadline {
  RunLoop.current.run(mode: .default, before: Date().addingTimeInterval(0.05))
}
if !finished { emit(["error": "timeout"]) }
exit(code)
