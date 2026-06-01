import http.server
import socketserver
import sys

PORT = 8888
DIRECTORY = "."

class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=DIRECTORY, **kwargs)

    def log_message(self, format, *args):
        # Override to keep terminal clean and pretty
        sys.stdout.write("  [Request] %s\n" % (format % args))

def main():
    socketserver.TCPServer.allow_reuse_address = True
    try:
        with socketserver.TCPServer(("", PORT), Handler) as httpd:
            print("=" * 60)
            print("   KNOCK KNOCK - INTRA-CAMPUS ECO-LOGISTICS ENGINE")
            print("=" * 60)
            print(f"  --> Local Dev Server running on: http://localhost:{PORT}")
            print("  --> Hit Ctrl+C to stop the server gracefully.")
            print("-" * 60)
            
            httpd.serve_forever()
    except KeyboardInterrupt:
        print("\n\n  [Server] Stopping dev server. Goodbye!\n")
        sys.exit(0)
    except Exception as e:
        print(f"\n  [Error] Failed to start dev server: {e}\n")
        sys.exit(1)

if __name__ == "__main__":
    main()
