import Foundation
import Speech
import AVFoundation

// Hey KAI. Project 6.2.
//
// Listens to the mic all the time and turns it into text ON THIS MAC with
// Apple's Speech framework. It only ever looks for its own name. When it hears
// "hey KAI" it waits for the rest of the sentence to stop, then writes one line
// of JSON to stdout: {"wake":true,"rest":"add gym at six"}. The app does the
// rest. If the Mac cannot recognise speech on-device, it refuses to run rather
// than send audio to a server: {"error":"no-on-device"}.
//
// Commands on stdin, one per line: "pause" (the app is listening itself) and
// "resume". Embeds build/wake-info.plist at link time for the usage strings.

setvbuf(stdout, nil, _IOLBF, 0)
func emit(_ d: [String: Any]) {
  if let j = try? JSONSerialization.data(withJSONObject: d), let s = String(data: j, encoding: .utf8) { print(s) }
}

// "hey kai" as the recogniser tends to hear it
let wakeRx = try! NSRegularExpression(pattern: #"\b(hey|hi|ok|okay|yo)[\s,.!]*(kai|kay|kye|ky|chi|kyle|guy|kite|k\.?\s?a\.?\s?i\.?|cai)\b"#, options: [.caseInsensitive])

final class Ears {
  let engine = AVAudioEngine()
  let rec = SFSpeechRecognizer(locale: Locale(identifier: "en-US"))
  var req: SFSpeechAudioBufferRecognitionRequest?
  var task: SFSpeechRecognitionTask?
  var paused = false
  var heard = false          // the name was heard in this stretch
  var rest = ""
  var quiet: Timer?
  var cycle: Timer?

  func start() throws {
    guard let rec = rec, rec.supportsOnDeviceRecognition else { emit(["error": "no-on-device"]); exit(4) }
    let input = engine.inputNode
    let fmt = input.outputFormat(forBus: 0)
    input.installTap(onBus: 0, bufferSize: 1024, format: fmt) { [weak self] buf, _ in
      guard let self = self, !self.paused else { return }
      self.req?.append(buf)
    }
    engine.prepare()
    try engine.start()
    begin()
    emit(["ready": true])
  }

  // a fresh recognition stretch; restarted every 50 seconds and after each wake
  func begin() {
    task?.cancel(); req?.endAudio()
    heard = false; rest = ""
    let r = SFSpeechAudioBufferRecognitionRequest()
    r.requiresOnDeviceRecognition = true
    r.shouldReportPartialResults = true
    r.taskHint = .dictation
    req = r
    task = rec?.recognitionTask(with: r) { [weak self] result, error in
      guard let self = self else { return }
      if let result = result { self.hear(result.bestTranscription.formattedString) }
      if error != nil && !self.paused { DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { self.begin() } }
    }
    cycle?.invalidate()
    cycle = Timer.scheduledTimer(withTimeInterval: 50, repeats: false) { [weak self] _ in
      guard let self = self, !self.heard else { return }
      self.begin()
    }
  }

  func hear(_ text: String) {
    let ns = text as NSString
    let all = wakeRx.matches(in: text, range: NSRange(location: 0, length: ns.length))
    guard let m = all.last else { return }
    heard = true
    rest = ns.substring(from: m.range.location + m.range.length).trimmingCharacters(in: .whitespacesAndNewlines.union(.punctuationCharacters))
    // the sentence is over when nothing new has been heard for a moment
    quiet?.invalidate()
    quiet = Timer.scheduledTimer(withTimeInterval: rest.isEmpty ? 0.9 : 1.3, repeats: false) { [weak self] _ in
      guard let self = self else { return }
      emit(["wake": true, "rest": self.rest])
      self.begin()
    }
  }
}

SFSpeechRecognizer.requestAuthorization { status in
  DispatchQueue.main.async {
    guard status == .authorized else { emit(["error": "not-authorized"]); exit(3) }
    do { try ears.start() } catch { emit(["error": "mic: \(error.localizedDescription)"]); exit(5) }
  }
}
let ears = Ears()

// pause and resume from the app, read on a background thread
DispatchQueue.global().async {
  while let line = readLine() {
    let cmd = line.trimmingCharacters(in: .whitespaces)
    DispatchQueue.main.async {
      if cmd == "pause" { ears.paused = true; ears.task?.cancel() }
      if cmd == "resume" && ears.paused { ears.paused = false; ears.begin() }
    }
  }
  exit(0)   // the app went away
}

RunLoop.main.run()
