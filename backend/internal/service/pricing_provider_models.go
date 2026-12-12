package service

import (
	"sort"
	"strings"

	"github.com/Wei-Shaw/sub2api/internal/domain"
)

// ListModelNamesForPlatform includes Gemini prices for Antigravity. Vertex
// entries qualify only when the exact model has a default Antigravity mapping.
func (s *PricingService) ListModelNamesForPlatform(platform domain.PlatformSpec) []string {
	if strings.TrimSpace(platform.LiteLLMProvider) == "" {
		return []string{}
	}
	if platform.ID != domain.PlatformAntigravity {
		return s.ListModelNamesByProvider(platform.LiteLLMProvider)
	}
	return s.listProviderModels(true, platform.LiteLLMProvider, "gemini")
}

func (s *PricingService) ListModelNamesByProvider(provider string) []string {
	return s.ListModelNamesByProviders(provider)
}

// ListModelNamesByProviders returns all unique model names in the catalog whose
// LiteLLMProvider matches any of the given provider strings (case-insensitive).
// Always returns a non-nil alphabetically sorted slice.
func (s *PricingService) ListModelNamesByProviders(providers ...string) []string {
	return s.listProviderModels(false, providers...)
}

func (s *PricingService) listProviderModels(includeAntigravityMappings bool, providers ...string) []string {
	providerSet := make(map[string]struct{}, len(providers))
	for _, provider := range providers {
		if p := strings.ToLower(strings.TrimSpace(provider)); p != "" {
			providerSet[p] = struct{}{}
		}
	}
	names := make([]string, 0)
	if len(providerSet) == 0 {
		return names
	}

	s.mu.RLock()
	for name, pricing := range s.pricingData {
		if pricing == nil {
			continue
		}
		_, matches := providerSet[strings.ToLower(pricing.LiteLLMProvider)]
		if !matches && includeAntigravityMappings && strings.HasPrefix(name, "gemini-") {
			_, matches = domain.DefaultAntigravityModelMapping[name]
		}
		if matches {
			names = append(names, name)
		}
	}
	s.mu.RUnlock()
	sort.Strings(names)
	return names
}
