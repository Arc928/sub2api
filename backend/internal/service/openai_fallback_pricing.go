package service

// Both the catalog and offline billing use these per-token rates. Each model
// has its own card, even when two versions currently have identical prices.
var versionedGPT6FallbackPrices = map[string]*LiteLLMModelPricing{
	"gpt-6.1-sol":   newGPT6FallbackPrice(2e-6, 10e-6, 2.5e-6, 0.1e-6),
	"gpt-6.1-terra": newGPT6FallbackPrice(1e-6, 5e-6, 1.25e-6, 0.05e-6),
	"gpt-6.2-sol":   newGPT6FallbackPrice(2e-6, 10e-6, 2.5e-6, 0.1e-6),
	"gpt-6.2-astra": newGPT6FallbackPrice(8e-6, 40e-6, 10e-6, 0.4e-6),
	"gpt-6.3-astra": newGPT6FallbackPrice(8e-6, 40e-6, 10e-6, 0.4e-6),
}

const gpt6PriorityRatio = 2

func newGPT6FallbackPrice(input, output, write, read float64) *LiteLLMModelPricing {
	return &LiteLLMModelPricing{
		InputCostPerToken:                   input,
		InputCostPerTokenPriority:           input * gpt6PriorityRatio,
		OutputCostPerToken:                  output,
		OutputCostPerTokenPriority:          output * gpt6PriorityRatio,
		CacheCreationInputTokenCost:         write,
		CacheCreationInputTokenCostPriority: write * gpt6PriorityRatio,
		CacheReadInputTokenCost:             read,
		CacheReadInputTokenCostPriority:     read * gpt6PriorityRatio,
		LongContextInputTokenThreshold:      272_000,
		LongContextInputCostMultiplier:      2,
		LongContextOutputCostMultiplier:     1.5,
		SupportsServiceTier:                 true,
		LiteLLMProvider:                     "openai",
		Mode:                                "chat",
		SupportsPromptCaching:               true,
	}
}

// Offline GPT-6 cards set an explicit write rate. In a live catalog the
// parser determines whether the operator supplied that field.
func gpt6BillingFallback(p *LiteLLMModelPricing) *ModelPricing {
	return &ModelPricing{
		InputPricePerToken:                 p.InputCostPerToken,
		InputPricePerTokenPriority:         p.InputCostPerTokenPriority,
		OutputPricePerToken:                p.OutputCostPerToken,
		OutputPricePerTokenPriority:        p.OutputCostPerTokenPriority,
		CacheCreationPriceExplicit:         true,
		CacheCreationPricePerToken:         p.CacheCreationInputTokenCost,
		CacheCreationPricePerTokenPriority: p.CacheCreationInputTokenCostPriority,
		CacheReadPricePerToken:             p.CacheReadInputTokenCost,
		CacheReadPricePerTokenPriority:     p.CacheReadInputTokenCostPriority,
		LongContextInputThreshold:          p.LongContextInputTokenThreshold,
		LongContextInputMultiplier:         p.LongContextInputCostMultiplier,
		LongContextOutputMultiplier:        p.LongContextOutputCostMultiplier,
	}
}
