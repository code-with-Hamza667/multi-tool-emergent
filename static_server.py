#!/usr/bin/env python3
"""
Simple static file server for the Multi Tool Web App
"""
import http.server
import socketserver
import os
from pathlib import Path

class CustomHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory="/app", **kwargs)
    
    def end_headers(self):
        # Add CORS headers
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        super().end_headers()

if __name__ == "__main__":
    PORT = 8090
    os.chdir("/app")
    
    with socketserver.TCPServer(("0.0.0.0", PORT), CustomHandler) as httpd:
        print(f"🚀 Multi Tool Web App server running at http://0.0.0.0:{PORT}")
        print(f"📂 Serving files from: {os.getcwd()}")
        httpd.serve_forever()