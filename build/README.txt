Drop a 1024x1024 icon.icns here to brand the packaged .app.

kokoro/  KAI's natural voice (project 5.5). Not in git, 88MB. Recreate with:
  node -e "import('kokoro-js').then(k=>k.KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX',{dtype:'q8'}))"
  then copy node_modules/@huggingface/transformers/.cache/onnx-community/Kokoro-82M-v1.0-ONNX
  (config.json, tokenizer.json, tokenizer_config.json, onnx/model_quantized.onnx)
  into build/kokoro/onnx-community/Kokoro-82M-v1.0-ONNX/
