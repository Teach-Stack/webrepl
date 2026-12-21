# WebREPL

WebREPL is a simple web based HTML/CSS/JS REPL created using service workers.

## How

By using service workers there is no need server/backend for running any code, it is all done in the client's browser. This reduces complexity and make's it super portable.

Code is stored locally in your browser using IndexedDB, so it persists between visits.

To share, the REPL is compressed utilizing [fflate](https://github.com/101arrowz/fflate), and URL-encoded into a single query parameter to produce a shareable link.

## Multiplayer

"Collaborate" starts a live session on the current REPL and gives you an invite link. Everyone with the link edits the same files at once, sees who is in which file, and gets their own local copy.

Connections are peer to peer. On networks that block them, traffic is relayed through Cloudflare's TURN service, which needs the `TURN_KEY_ID` and `TURN_KEY_API_TOKEN` secrets set on the worker (or in `.env` for development). Without them, PeerJS's default relay is used.

## Why

I primarily developed this for my own classroom when I teach a small HTML & CSS foundations unit, it allows me to introduce students to the HTML & CSS web development without needing to setup and entire development environment.

## Current Limitations

- Simple file structures only
- No uploading of assets
