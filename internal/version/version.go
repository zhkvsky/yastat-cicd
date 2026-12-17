// Package version holds build-time version metadata injected via -ldflags.
package version

import "fmt"

// Build-time variables overridden by Go linker flags (-ldflags) during CI/CD builds.
var (
	Version     = "dev"
	Commit      = "unknown"
	BuildTime   = "unknown"
	Environment = "local"
)

// Info describes the current build and deployment version of YaStat.
type Info struct {
	Version     string `json:"version"`
	Commit      string `json:"commit"`
	BuildTime   string `json:"build_time"`
	Environment string `json:"environment"`
}

// Current returns a snapshot of the build-time version metadata.
func Current() Info {
	return Info{
		Version:     Version,
		Commit:      Commit,
		BuildTime:   BuildTime,
		Environment: Environment,
	}
}

// String formats version metadata as a single human-readable line.
func (i Info) String() string {
	return fmt.Sprintf("yastat %s (commit=%s, built=%s, env=%s)", i.Version, i.Commit, i.BuildTime, i.Environment)
}
