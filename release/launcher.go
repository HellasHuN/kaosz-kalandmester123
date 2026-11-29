// Launch the bundled KÁOSZ build over loopback without an external runtime.
package main

import (
	"flag"
	"fmt"
	"log"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"time"
)

func main() {
	noBrowser := flag.Bool("no-browser", false, "csak a helyi kiszolgáló indítása")
	flag.Parse()
	executable, err := os.Executable()
	if err != nil {
		log.Fatal(err)
	}
	dir := filepath.Join(filepath.Dir(executable), "app")
	if _, err := os.Stat(filepath.Join(dir, "index.html")); err != nil {
		log.Fatal("Az app mappa hiányzik. Bontsd ki a teljes ZIP-et egy mappába.")
	}
	const address = "127.0.0.1:18662"
	const url = "http://" + address + "/"
	listener, err := net.Listen("tcp4", address)
	if err != nil {
		log.Fatal("A helyi port foglalt. Ha a TESZT 1.1 már fut, nyisd meg ezt a címet: ", url)
	}
	server := &http.Server{
		Handler:           http.FileServer(http.Dir(dir)),
		ReadHeaderTimeout: 5 * time.Second,
	}
	fmt.Println("KÁOSZ TESZT 1.1 ·", url)
	fmt.Println("A leállításhoz zárd be ezt az ablakot.")
	if !*noBrowser {
		command := exec.Command("xdg-open", url)
		if runtime.GOOS == "windows" {
			command = exec.Command("rundll32.exe", "url.dll,FileProtocolHandler", url)
		}
		if err := command.Start(); err != nil {
			fmt.Println("Írd be a címet a böngészőbe:", url)
		}
	}
	log.Fatal(server.Serve(listener))
}
