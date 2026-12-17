package version

import (
	"strings"
	"testing"
)

func TestCurrentAndString(t *testing.T) {
	info := Current()

	if info.Version == "" {
		t.Error("expected non-empty Version")
	}

	if info.Commit == "" {
		t.Error("expected non-empty Commit")
	}

	formatted := info.String()

	if !strings.Contains(formatted, info.Version) {
		t.Errorf("expected formatted string %q to contain version %q", formatted, info.Version)
	}

	if !strings.Contains(formatted, info.Commit) {
		t.Errorf("expected formatted string %q to contain commit %q", formatted, info.Commit)
	}
}

func TestInfoString_CustomValues(t *testing.T) {
	info := Info{
		Version:     "v1.0.0",
		Commit:      "abc1234",
		BuildTime:   "2026-12-17T10:00:00Z",
		Environment: "prod",
	}

	got := info.String()
	expected := "yastat v1.0.0 (commit=abc1234, built=2026-12-17T10:00:00Z, env=prod)"

	if got != expected {
		t.Errorf("expected %q, got %q", expected, got)
	}
}
