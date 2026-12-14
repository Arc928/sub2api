package service

import (
	"encoding/json"
	"slices"
)

// PlazaModelMetadata 只包含价格目录中可公开的模型规格。缺失的能力与明确不支持分开处理。
type PlazaModelMetadata struct {
	ContextWindow           int      `json:"context_window,omitempty"`
	MaxInputTokens          int      `json:"max_input_tokens,omitempty"`
	MaxOutputTokens         int      `json:"max_output_tokens,omitempty"`
	SupportedEndpoints      []string `json:"supported_endpoints,omitempty"`
	SupportsReasoning       *bool    `json:"supports_reasoning,omitempty"`
	SupportsVision          *bool    `json:"supports_vision,omitempty"`
	SupportsFunctionCalling *bool    `json:"supports_function_calling,omitempty"`
}

// 单独解析展示字段，避免格式异常导致有效价卡被跳过。
func parsePlazaModelMetadata(raw json.RawMessage) *PlazaModelMetadata {
	var entry struct {
		PlazaModelMetadata
		SupportedModalities []string `json:"supported_modalities"`
	}
	if err := json.Unmarshal(raw, &entry); err != nil {
		return nil
	}
	entry.ContextWindow = max(0, entry.ContextWindow)
	entry.MaxInputTokens = max(0, entry.MaxInputTokens)
	entry.MaxOutputTokens = max(0, entry.MaxOutputTokens)
	if entry.SupportsVision == nil && slices.Contains(entry.SupportedModalities, "image") {
		entry.SupportsVision = new(true)
	}
	return &entry.PlazaModelMetadata
}

func (s *PricingService) plazaModelMetadata(name, platform string) *PlazaModelMetadata {
	// 计费的系列兜底价不能用于推断未知型号的规格。
	card := s.GetIdentifiedModelPricing(name)
	if card == nil || card.plazaMetadata == nil {
		return nil
	}
	metadata := *card.plazaMetadata
	metadata.SupportedEndpoints = nil
	for _, path := range card.plazaMetadata.SupportedEndpoints {
		if plazaEndpointAllowed(path, platform) && !slices.Contains(metadata.SupportedEndpoints, path) {
			metadata.SupportedEndpoints = append(metadata.SupportedEndpoints, path)
		}
	}
	if metadata.ContextWindow == 0 && metadata.MaxInputTokens == 0 && metadata.MaxOutputTokens == 0 &&
		len(metadata.SupportedEndpoints) == 0 && metadata.SupportsReasoning == nil &&
		metadata.SupportsVision == nil && metadata.SupportsFunctionCalling == nil {
		return nil
	}
	return &metadata
}

// 与 server/routes/gateway.go 保持一致，只展示本平台支持的公开路径。
func plazaEndpointAllowed(path, platform string) bool {
	switch path {
	case "/v1/chat/completions", "/v1/responses", "/v1/messages":
		return true
	case "/v1/embeddings":
		return platform == PlatformOpenAI
	case "/v1/images/generations", "/v1/images/edits":
		return platform == PlatformOpenAI || platform == PlatformGrok
	case "/v1/videos", "/v1/videos/generations", "/v1/videos/edits", "/v1/videos/extensions",
		"/v1/realtime", "/v1/tts", "/v1/stt":
		return platform == PlatformGrok
	default:
		return false
	}
}
