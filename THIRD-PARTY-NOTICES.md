# Third-party notices

This bot contains code from other projects. Their licenses require that their
copyright and permission notices stay with the code, so they are kept here.

## Priyansh-bot-v2 (the original bot this project is built on)

MIT License

Copyright (c) 2024 Priyansh Rajput

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## fca-priyansh 18.0.0 (the Messenger library, now the shayan-fca folder)

Its own MIT license is kept in shayan-fca/LICENSE.

## fb-messenger-e2ee 0.1.8 (encrypted chats, the fme folder)

AGPL-3.0-or-later, by HerokeyVN: https://github.com/HerokeyVN/FB-Messenger-E2EE
Its license is kept in fme/LICENSE. Because of the AGPL, the source of this bot is kept public.

Modified (2026-12-03): fme/dist/index.cjs has a new function `sendE2EEMediaGroup` so photos, videos,
audio and files can be sent to encrypted groups (upstream 0.1.8 threw "E2EE group ... send is not implemented yet").
Modified (2026-12-03): when a message can't be decrypted because our saved device lost a signed prekey
("SignedPreKey N not found"), the handler uploads a new signed prekey and sends a retry receipt
(upstream did not retry on this error, so encrypted inbox chats stayed broken).
Modified (2026-12-03): uploadPreKeys keeps the current signed prekey instead of making a new one on
every upload (a new one is made only when the old one was lost), so a restored device keeps matching the server.
On recovery, new one-time prekey ids skip ahead by 1000 so they don't clash with prekeys the server still has.
