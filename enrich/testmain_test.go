package enrich

import (
	"os"
	"testing"

	"github.com/burakkocer/penx/db"
)

func TestMain(m *testing.M) {
	db.SuffixTestDatabase("enrich")
	os.Exit(m.Run())
}
