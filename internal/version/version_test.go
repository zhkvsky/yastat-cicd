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
