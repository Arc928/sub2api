package geminicli

import (
	"testing"

	"github.com/Wei-Shaw/sub2api/internal/pkg/gemini"
)

func TestDefaultModelsMatchGeminiFallback(t *testing.T) {
	native := gemini.DefaultModels()
	if len(native) != len(DefaultModels) {
		t.Fatalf("Gemini fallback has %d models, admin catalog has %d", len(native), len(DefaultModels))
	}
	for i, model := range DefaultModels {
		if native[i].Name != "models/"+model.ID {
			t.Errorf("catalog mismatch at %d: %q vs %q", i, native[i].Name, model.ID)
		}
	}
}

func TestDefaultModels_ContainsImageModels(t *testing.T) {
	t.Parallel()

	byID := make(map[string]Model, len(DefaultModels))
	for _, model := range DefaultModels {
		byID[model.ID] = model
	}

	required := []string{
		"gemini-4-carbon",
		"gemini-3.1-flash-image",
		"gemini-3-pro-image",
		DefaultTestModel,
	}

	for _, id := range required {
		if _, ok := byID[id]; !ok {
			t.Fatalf("expected curated Gemini model %q to exist", id)
		}
	}
}

func TestGoogleOneModels_ExcludeUnsupportedNewAndImageModels(t *testing.T) {
	t.Parallel()

	mapping := GoogleOneModelMapping()
	for _, id := range []string{"gemini-2.0-flash", "gemini-2.5-flash", "gemini-2.5-pro"} {
		if mapping[id] != id {
			t.Fatalf("expected Google One model %q to map to itself", id)
		}
	}
	for _, id := range []string{"gemini-2.5-flash-image", "gemini-3.1-flash-image", "gemini-3.5-flash", "gemini-4-carbon", "gemini-4-neon"} {
		if _, ok := mapping[id]; ok {
			t.Fatalf("did not expect unsupported Google One model %q", id)
		}
	}

	mapping["gemini-2.5-flash"] = "mutated"
	if GoogleOneModelMapping()["gemini-2.5-flash"] != "gemini-2.5-flash" {
		t.Fatal("GoogleOneModelMapping must return a defensive copy")
	}
}
