//go:build unit

package service

import (
	"encoding/json"
	"os"
	"path/filepath"
	"testing"

	"github.com/Wei-Shaw/sub2api/internal/pkg/openai"
	"github.com/stretchr/testify/require"
)

func TestVersionedGPT6FallbackPricing(t *testing.T) {
	data, err := os.ReadFile(filepath.Join("..", "..", "resources", "model-pricing", "model_prices_and_context_window.json"))
	require.NoError(t, err)
	var bundled map[string]json.RawMessage
	require.NoError(t, json.Unmarshal(data, &bundled))
	billing := NewBillingService(nil, nil)
	catalog := &PricingService{}
	for _, id := range openai.DefaultModelIDs() {
		if openai.VersionedGPT6ModelID(id) == "" {
			continue
		}
		t.Run(id, func(t *testing.T) {
			var want LiteLLMModelPricing
			require.NoError(t, json.Unmarshal(bundled[id], &want))
			got := catalog.GetModelPricing(id + "-high")
			require.NotNil(t, got)
			require.Equal(t, want.InputCostPerToken, got.InputCostPerToken)
			require.Equal(t, want.OutputCostPerToken, got.OutputCostPerToken)
			require.Equal(t, want.CacheCreationInputTokenCost, got.CacheCreationInputTokenCost)
			require.Equal(t, want.CacheReadInputTokenCost, got.CacheReadInputTokenCost)
			require.Equal(t, want.LongContextInputTokenThreshold, got.LongContextInputTokenThreshold)
			require.Equal(t, want.LongContextInputCostMultiplier, got.LongContextInputCostMultiplier)
			require.Equal(t, want.LongContextOutputCostMultiplier, got.LongContextOutputCostMultiplier)
			price := billing.getFallbackPricing("openai/" + id + "-max")
			require.NotNil(t, price)
			require.True(t, price.CacheCreationPriceExplicit)
			require.Equal(t, want.InputCostPerTokenPriority, price.InputPricePerTokenPriority)
			require.Equal(t, want.OutputCostPerTokenPriority, price.OutputPricePerTokenPriority)
			require.Equal(t, want.CacheCreationInputTokenCostPriority, price.CacheCreationPricePerTokenPriority)
			require.Equal(t, want.CacheReadInputTokenCostPriority, price.CacheReadPricePerTokenPriority)
		})
	}
	require.NotSame(t, billing.fallbackPrices["gpt-6.2-astra"], billing.fallbackPrices["gpt-6.3-astra"])
	require.NotSame(t, catalog.GetModelPricing("gpt-6.2-astra"), catalog.GetModelPricing("gpt-6.3-astra"))
	custom := &LiteLLMModelPricing{InputCostPerToken: 1e-6, CacheCreationInputTokenCostExplicit: true}
	catalog.pricingData = map[string]*LiteLLMModelPricing{"gpt-6.3-astra": custom}
	require.Same(t, custom, catalog.GetModelPricing("gpt-6.3-astra-persistent"))
	require.NotSame(t, custom, catalog.GetModelPricing("gpt-6.2-astra"))
	price, err := NewBillingService(nil, catalog).GetModelPricing("gpt-6.3-astra-persistent")
	require.NoError(t, err)
	require.Zero(t, price.CacheCreationPricePerToken)
	require.Zero(t, price.CacheCreationPricePerTokenPriority)
}
