# Relay

**Relay lets a team chat, share files and confirm important updates without internet access.** It works in a browser on phones and laptops.

Imagine the college Wi-Fi stops working during a hackathon. Your team can connect to one private hotspot, open Relay and share the final presentation. The hotspot connects your devices to each other, even when it has no internet connection.

## What you need

| Who | What they need |
| --- | --- |
| The host | One laptop with the Relay project folder and [Node.js](https://nodejs.org/) installed |
| Everyone else | A phone or laptop with a web browser |
| The whole team | The same private Wi-Fi hotspot or local router |

The **host** is the person who starts Relay. Their laptop runs the app for everyone. Only the host needs the project files and Node.js.

## 1. Connect your devices

1. Turn on a password-protected hotspot or use a private Wi-Fi router.
2. Connect the host laptop and all teammates to that network.
3. If a device says **No internet**, choose **Stay connected**.

Some phones turn off their hotspot when mobile data is disabled. If that happens, try another hotspot or a private router. The router can work without an internet connection.

## 2. Start Relay on the host laptop

If this is your first time, install Node.js 22 or 24 before going offline. If Relay already works on your laptop, skip this step.

Extract the ZIP file and open the **Relay-QuickStart** folder. Keep all the files together. Open the launcher for your computer.

| Computer | What to open |
| --- | --- |
| Windows | Double-click `Start Relay.bat` |
| Mac | Double-click `Start Relay.command` |
| Linux | Open `Start Relay.sh` and choose **Run in Terminal** if asked |

A small window opens and your browser loads Relay automatically. You do not need to type any commands. If the browser stays closed, open [http://127.0.0.1:8787](http://127.0.0.1:8787) on the host laptop.

**Keep the launcher window open and the laptop awake** while your team uses Relay.

## 3. Create a room and invite your team

### On the host laptop

1. Select **Create room**.
2. Enter your name and a team name, such as **Pixel Pioneers**.
3. Click **Create room**.
4. Click **Invite** to show the QR code. If you see several addresses, choose the one for your team’s hotspot or router.

### On a teammate’s phone

1. Join the same Wi-Fi network as the host.
2. Scan the QR code with your phone’s camera and open the link.
3. Enter your name. The room code should already be filled in.
4. Tap **Join room**.

### If you cannot scan the QR code

Open the full invite link from the host’s screen in your browser. You can also type the host’s network address, select **Join room** and enter the eight-character room code.

For example, the address might look like `http://192.168.1.20:8787`. Use the address shown by your host. On a phone, `localhost` and `127.0.0.1` point back to the phone itself.

## 4. Use your room

| To do this | Follow these steps |
| --- | --- |
| Send a message | Open **Chat**, type a message and tap the send arrow. |
| Make an announcement | Open **Updates**, type your announcement and send it. It also appears in Chat. |
| Confirm an update | Tap **Got it**. Your name appears below the update so everyone can see who confirmed. |
| Share a file | Open **Files**, tap the paperclip and choose a file. |
| Save a file | Tap the file name to download it to your device. |
| See who is online | Open the **online** list in the room. |
| Leave the room | Select **Leave room**. Others can keep using the room while the host keeps Relay running. |

**Quick check** — Send “Can everyone see this?” from the laptop. Reply from a phone, then share a small file and open it on the other device. Try this before the event.

## 5. Save your work and stop Relay

Relay keeps messages and files temporarily in the host laptop’s memory. Download important files and copy any messages you want to keep.

When everyone is finished, click inside the launcher window and press **Ctrl+C**. This stops Relay and clears every room on that host. Closing the browser tab alone leaves the server running.

## Common problems

| Problem | What to try |
| --- | --- |
| The launcher says Node.js is missing. | Install Node.js on the host laptop, then reopen the launcher. |
| A phone cannot open the invite. | Check that both devices are on the same hotspot. Open **Invite** again and check the network address. |
| Everyone is on the same network but the link still fails. | Some hotspots block devices from reaching each other. Try another private network. If the host firewall asks, allow Node.js on the trusted private network only. |
| Relay says **Reconnecting…** | Check that the host is awake and the launcher is open. Rejoin the same Wi-Fi. Check Chat before resending a failed message. |
| A file will not upload. | Choose a non-empty file up to 10 MiB. If the room is full, save your files and start another room. |
| The room disappeared. | If the host stopped Relay or the room expired, create a new room and share a fresh invite. |

## How Relay works and what to expect

- **Connection:** The host laptop receives messages and files and shares them with room members over the local network. Browsers check for updates about every 1.5 seconds. No cloud account is needed.
- **Storage:** Each room keeps its latest 500 entries and up to 50 MiB of files. Older entries and their files are removed as new ones arrive. Rooms expire after about two hours without activity.
- **Privacy:** Anyone on the network with the room code can join and see the retained history. Relay uses unencrypted HTTP. Use it with people you trust and keep passwords and sensitive documents out of the room.
- **Bluetooth:** Relay has no built-in Bluetooth chat. If your devices support a Bluetooth personal area network (PAN), you can set it up in device settings and use its network address. Pairing alone is not enough. A private Wi-Fi hotspot is the simplest option.

## For anyone exploring the code

| File or folder | What it does |
| --- | --- |
| `Start Relay.bat`, `Start Relay.command`, `Start Relay.sh` | Start Relay on Windows, Mac or Linux. |
| `launch.js` | Opens the browser when Relay is ready. |
| `server.js` | Manages rooms, members, messages and files. |
| `public/` | Contains the pages, design, artwork and browser controls. |
| `vendor/` | Contains the QR code generator and its license information. |
| `test.js` | Checks that the main server features work. |
| `BUILD_PROMPT.md` | Describes the project for anyone who wants to build on it. |

Developers can run `node test.js` in the project folder to check the server or `node server.js` to start it manually. Neither command is needed for everyday use.
