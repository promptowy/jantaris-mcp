# jantaris-mcp

Official **Model Context Protocol (MCP)** server for [Jantaris](https://jantaris.com) - one pay-as-you-go API key for **90+ AI video, image, music & LLM models**:

- **Video:** Wan 4 (HappyWan, up to 45s with native audio), Seedance 2.5, Kling 3.0, Veo 3.1
- **Images:** Nano Banana 3 (1K-8K, native transparent PNG, editable SVG layers), Nano Banana Pro, GPT Image 2.6, FLUX 2 Pro
- **Chat (LLM):** Claude Opus 5.5, Claude Sonnet 5, GPT-6 Luna, DeepSeek V4 Pro/Flash, Gemini 4
- **Billing:** Pay-as-you-go (no subscription, balance never expires, failed runs cost $0). Verified accounts get **$1 USD (or 5 PLN) welcome credit** + **+10% bonus** on first top-up.

## Quick start (npx - zero dependencies)

Get an API key at [jantaris.com/dashboard](https://jantaris.com/dashboard) (or Polish PLN + VAT invoice at [jantaris.com/pl/panel](https://jantaris.com/pl/panel)).

### Claude Code
```bash
claude mcp add jantaris -e JANTARIS_API_KEY=jt_live_YOUR_KEY -- npx -y github:promptowy/jantaris-mcp
```

### Cursor / Windsurf / Claude Desktop / Antigravity (`mcp.json`)
```json
{
  "mcpServers": {
    "jantaris": {
      "command": "npx",
      "args": ["-y", "github:promptowy/jantaris-mcp"],
      "env": {
        "JANTARIS_API_KEY": "jt_live_YOUR_KEY"
      }
    }
  }
}
```

### Codex CLI (`~/.codex/config.toml`)
```toml
[mcp_servers.jantaris]
command = "npx"
args = ["-y", "github:promptowy/jantaris-mcp"]

[mcp_servers.jantaris.env]
JANTARIS_API_KEY = "jt_live_YOUR_KEY"
```

### Hosted HTTP MCP (no Node required)
Jantaris also exposes a hosted Streamable HTTP MCP server at `https://jantaris.com/mcp` - see [jantaris.com/docs/mcp](https://jantaris.com/docs/mcp).

## Available tools

| Tool | Description |
|---|---|
| `jantaris_list_models` | List active video, image, audio and LLM models with live unit pricing |
| `jantaris_price_index` | Fetch the live Jantaris API Price Index (10s clip, 100 images, 1,000 replies) |
| `jantaris_balance` | Check remaining prepaid balance |
| `jantaris_generate_image` | Generate or edit images (`nano-banana-3`, `gpt-image-2.6`, `flux-2-pro`, transparent PNG & SVG layers) |
| `jantaris_generate_video` | Generate AI videos (`wan-4` up to 45s, `seedance-2.5`, `kling-3.0`, `veo-3.1`) |
| `jantaris_chat` | Run prompts against Claude, GPT, Gemini and DeepSeek models |

## Links
- Live API Price Index: https://jantaris.com/api-price-index
- Full LLM reference: https://jantaris.com/llms-full.txt
- API Docs: https://jantaris.com/docs
- License: MIT
