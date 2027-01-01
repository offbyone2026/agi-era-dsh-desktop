# Your patch layer for this dsh profile, applied after every bundle layer:
# a top-level YAML array of loader patch entries (id-targeted config
# overrides, disables, and insert lists; `!!js` expressions allowed).
- id: agent-default-model
  name: "@deepseek-ai/dsh-agent-default-model"
  config:
    provider: scnet
    model: GLM-5.3-Flash
- id: ui-settings-account
  name: "@deepseek-ai/dsh-client-ui-settings-account"
  config:
    version: 1
    step: done
    purpose: both
    process: standard
    completion: completed
    usage: detailed
    developerTools: true
- id: ui-chat
  name: "@deepseek-ai/dsh-client-ui-chat"
  config:
    transcriptView: standard
    performanceUsage: detailed
- id: ui-settings
  name: "@deepseek-ai/dsh-client-ui-settings"
  config:
    enabled: true
- id: agent-preset-registry
  name: "@deepseek-ai/dsh-agent-preset-registry"
  config:
    default: standard
    selectedDefault: standard
- id: llm-pi-ai
  name: "@deepseek-ai/dsh-llm-pi-ai"
  config:
    providers:
      scnet:
        apiKeyEnv: SCNET_API_KEY
        displayName: SCNet 超算互联网
        api: openai-completions
        baseURL: https://api.scnet.cn/api/llm/v1
        models:
          - id: GLM-5.3-Flash
            name: GLM-5.3-Flash
          - id: SCNet-Max
            name: SCNet-Max
      llm-token:
        apiKeyEnv: LLMTOKEN_API_KEY
        displayName: llm-token 聚合 API
        api: openai-completions
        baseURL: https://api.llm-token.cn/v1
        models:
          - id: LongCat-2.0
            name: LongCat-2.0
          - id: LongCat-2.5
            name: LongCat-2.5
          - id: MiniMax-H3-Image
            name: MiniMax-H3-Image
          - id: MiniMax-H3-Image-Highspeed
            name: MiniMax-H3-Image-Highspeed
          - id: MiniMax-M2.7
            name: MiniMax-M2.7
          - id: MiniMax-M2.7-highspeed
            name: MiniMax-M2.7-highspeed
          - id: MiniMax-M3
            name: MiniMax-M3
          - id: MiniMax-M3-highspeed
            name: MiniMax-M3-highspeed
          - id: MiniMax-M3.1
            name: MiniMax-M3.1
          - id: MiniMax-M3.1-flash
            name: MiniMax-M3.1-flash
          - id: MiniMax-M4
            name: MiniMax-M4
          - id: claude-fable-5
            name: claude-fable-5
          - id: claude-fable-5-1
            name: claude-fable-5-1
          - id: claude-fable-5-2
            name: claude-fable-5-2
          - id: claude-haiku-4-5-20251001
            name: claude-haiku-4-5-20251001
          - id: claude-opus-4-5-20251101
            name: claude-opus-4-5-20251101
          - id: claude-opus-4-5-20251101-thinking
            name: claude-opus-4-5-20251101-thinking
          - id: claude-opus-4-6
            name: claude-opus-4-6
          - id: claude-opus-4-6-high
            name: claude-opus-4-6-high
          - id: claude-opus-4-6-low
            name: claude-opus-4-6-low
          - id: claude-opus-4-6-max
            name: claude-opus-4-6-max
          - id: claude-opus-4-6-medium
            name: claude-opus-4-6-medium
          - id: claude-opus-4-7
            name: claude-opus-4-7
          - id: claude-opus-4-7-high
            name: claude-opus-4-7-high
          - id: claude-opus-4-7-low
            name: claude-opus-4-7-low
          - id: claude-opus-4-7-max
            name: claude-opus-4-7-max
          - id: claude-opus-4-7-medium
            name: claude-opus-4-7-medium
          - id: claude-opus-4-7-thinking
            name: claude-opus-4-7-thinking
          - id: claude-opus-4-7-xhigh
            name: claude-opus-4-7-xhigh
          - id: claude-opus-4-8
            name: claude-opus-4-8
          - id: claude-opus-5
            name: claude-opus-5
          - id: claude-opus-5-5
            name: claude-opus-5-5
          - id: claude-opus-5-6
            name: claude-opus-5-6
          - id: claude-opus-5.6
            name: claude-opus-5.6
          - id: claude-sonnet-4-6
            name: claude-sonnet-4-6
          - id: claude-sonnet-5-5
            name: claude-sonnet-5-5
          - id: claude-sonnet-5-6
            name: claude-sonnet-5-6
          - id: claude-sonnet-5.6
            name: claude-sonnet-5.6
          - id: deepseek-v4-flash
            name: deepseek-v4-flash
          - id: deepseek-v4-pro
            name: deepseek-v4-pro
          - id: deepseek-v4.1-flash
            name: deepseek-v4.1-flash
          - id: doubao-seed-2.0-lite
            name: doubao-seed-2.0-lite
          - id: doubao-seed-2.1-turbo
            name: doubao-seed-2.1-turbo
          - id: gemini-3.8-flash
            name: gemini-3.8-flash
          - id: gemini-4-carbon
            name: gemini-4-carbon
          - id: gemini-4-hydrogen
            name: gemini-4-hydrogen
          - id: gemini-4-neon
            name: gemini-4-neon
          - id: glm-5.2
            name: glm-5.2
          - id: glm-5.3
            name: glm-5.3
          - id: glm-5.3-flash
            name: glm-5.3-flash
          - id: glm-5.4
            name: glm-5.4
          - id: gpt-5.5
            name: gpt-5.5
          - id: gpt-5.6-luna
            name: gpt-5.6-luna
          - id: gpt-5.6-sol
            name: gpt-5.6-sol
          - id: gpt-5.6-terra
            name: gpt-5.6-terra
          - id: gpt-6-astra
            name: gpt-6-astra
          - id: gpt-6-luna
            name: gpt-6-luna
          - id: gpt-6-sol
            name: gpt-6-sol
          - id: gpt-6.1-sol
            name: gpt-6.1-sol
          - id: gpt-6.1-terra
            name: gpt-6.1-terra
          - id: gpt-6.2-astra
            name: gpt-6.2-astra
          - id: gpt-6.2-sol
            name: gpt-6.2-sol
          - id: gpt-6.3-astra
            name: gpt-6.3-astra
          - id: gpt-image-2
            name: gpt-image-2
          - id: gpt-image-2-4k
            name: gpt-image-2-4k
          - id: gpt-image-2.5
            name: gpt-image-2.5
          - id: gpt-image-2.5-flare
            name: gpt-image-2.5-flare
          - id: gpt-image-2.5-sunburst
            name: gpt-image-2.5-sunburst
          - id: gpt-image-2.6
            name: gpt-image-2.6
          - id: gpt-image-2.6-flare
            name: gpt-image-2.6-flare
          - id: gpt-image-2.6-sunburst
            name: gpt-image-2.6-sunburst
          - id: grok-4.5
            name: grok-4.5
          - id: grok-4.6
            name: grok-4.6
          - id: grok-4.7
            name: grok-4.7
          - id: gs-flash
            name: gs-flash
          - id: hy4
            name: hy4
          - id: hy4-flash
            name: hy4-flash
          - id: image-01
            name: image-01
          - id: image-01-live
            name: image-01-live
          - id: jev-latest
            name: jev-latest
          - id: kimi-k2.6
            name: kimi-k2.6
          - id: kimi-k2.7
            name: kimi-k2.7
          - id: kimi-k2.8
            name: kimi-k2.8
          - id: kimi-k3
            name: kimi-k3
          - id: kimi-k3.1-pro
            name: kimi-k3.1-pro
          - id: kimi-k3.2-flash
            name: kimi-k3.2-flash
          - id: mimo-v2.6-flash
            name: mimo-v2.6-flash
          - id: mimo-v2.6-pro
            name: mimo-v2.6-pro
          - id: mimo-v2.6-pro-ultraspeed
            name: mimo-v2.6-pro-ultraspeed
          - id: naive-n0.5-flash
            name: naive-n0.5-flash
          - id: nano-banana-2
            name: nano-banana-2
          - id: nano-banana-3-1k
            name: nano-banana-3-1k
          - id: nano-banana-3-2k
            name: nano-banana-3-2k
          - id: nano-banana-3-4k
            name: nano-banana-3-4k
          - id: nano-banana-3-8k
            name: nano-banana-3-8k
          - id: qwen3.7-max
            name: qwen3.7-max
          - id: qwen3.7-plus
            name: qwen3.7-plus
          - id: qwen3.8-flash
            name: qwen3.8-flash
          - id: qwen3.8-max
            name: qwen3.8-max
- id: ui-settings-general
  name: "@deepseek-ai/dsh-client-ui-settings-general"
  config:
    welcomeNoticeVersion: 2026-09-28.1
# 语音输入：强制走本地 SenseVoice，不依赖 DeepSeek 云端余额
- id: speech-to-text
  name: "@deepseek-ai/dsh-experimental-speech-to-text"
  config:
    defaultProvider: sensevoice-local
    autoOrder: [ sensevoice-local ]
- id: speech-to-text-sensevoice
  name: "@deepseek-ai/dsh-experimental-speech-to-text-sensevoice"
  config:
    dataRoot: "{{USERPROFILE}}/.dsh/speech-to-text/sensevoice"
    modelDirectory: "{{USERPROFILE}}/AppData/Local/dsh-voice-mode/models/csukuangfj/she\
      rpa-onnx-sense-voice-zh-en-ja-ko-yue-2024-07-17"
    vadModelPath: "{{USERPROFILE}}/AppData/Local/dsh-voice-mode/models/csukuangfj/vad/s\
      ilero_vad.onnx"
