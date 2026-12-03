# Future Geography deck handoff

- Both closing choices lead to the same wrap-up on slide 14. Test **No — Final Wrap-Up** and **Yes — One More Question → Proceed to Final & Thank You** after changing the closing layout.
- Keep the reel previews and GitHub QR code in `assets/showcase/`. The previous closing QR used a third-party request at presentation time. The local assets let the wrap-up work without a network connection.
- If replacing the QR code, decode the actual image to confirm it opens `https://github.com/jz0204`. Keep the white margin around the code for scanning.
- Keep `minmax(0, 1fr)` on the mobile showcase column. A plain `1fr` can take the reel’s full width and push the QR code off the screen.
- When changing `styles.css` or `app.js`, advance their version query strings in `index.html` so GitHub Pages visitors load the updated files together.
